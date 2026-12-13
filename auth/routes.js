const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const { safeTokenEqual } = require("./security");
const rateLimit = require("express-rate-limit");
const nodemailer = require("nodemailer");
const db = require("./db");

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false });
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false });

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });
const emailOk = (value) => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const passwordOk = (value) => typeof value === "string" && value.length >= 12 && value.length <= 128;

function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Please sign in to continue." });
  next();
}
function requireAdmin(req, res, next) {
  if (req.session.user?.role !== "admin") return res.status(403).json({ error: "Administrator access required." });
  next();
}
function requireCsrf(req, res, next) {
  const sent = req.get("x-csrf-token");
  const expected = req.session.csrfToken;
  if (!safeTokenEqual(sent, expected)) {
    return res.status(403).json({ error: "Security token expired. Refresh the page and try again." });
  }
  next();
}
function makeCsrf(req) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  return req.session.csrfToken;
}
function regenerate(req) {
  return new Promise((resolve, reject) => req.session.regenerate((err) => err ? reject(err) : resolve()));
}
function save(req) {
  return new Promise((resolve, reject) => req.session.save((err) => err ? reject(err) : resolve()));
}
async function sendResetEmail(email, token) {
  const base = (process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
  const url = `${base}/auth/reset-password.html?token=${encodeURIComponent(token)}`;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    if (process.env.NODE_ENV === "production") throw new Error("Password reset email is not configured.");
    console.info(`[development only] Password reset link for ${email}: ${url}`);
    return;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Reset your Jether Studio password",
    text: `Use this link within 30 minutes to reset your password: ${url}\n\nIf you did not request this, ignore this email.`
  });
}

router.get("/csrf", (req, res) => res.json({ csrfToken: makeCsrf(req) }));
router.get("/me", (req, res) => res.json({ user: req.session.user || null, csrfToken: makeCsrf(req) }));

router.post("/register", authLimiter, requireCsrf, async (req, res, next) => {
  try {
    if (process.env.ALLOW_PUBLIC_REGISTRATION !== "true") return res.status(403).json({ error: "Public registration is disabled. Ask the site administrator for an account." });
    const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 80) : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = req.body.password;
    if (name.length < 2 || !emailOk(email) || !passwordOk(password)) return res.status(400).json({ error: "Enter a name, valid email, and password of at least 12 characters." });
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare("INSERT INTO users (name,email,password_hash) VALUES (?,?,?)").run(name, email, hash);
    const user = db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(result.lastInsertRowid);
    await regenerate(req);
    req.session.user = publicUser(user);
    makeCsrf(req);
    await save(req);
    res.status(201).json({ user: req.session.user });
  } catch (err) {
    if (String(err.code || "").startsWith("SQLITE_CONSTRAINT")) return res.status(409).json({ error: "An account with that email already exists." });
    next(err);
  }
});

router.post("/login", authLimiter, requireCsrf, async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" && req.body.password.length <= 128 ? req.body.password : "";
    const user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
    const valid = user && await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: "Email or password is incorrect." });
    await regenerate(req);
    req.session.user = publicUser(user);
    makeCsrf(req);
    await save(req);
    res.json({ user: req.session.user });
  } catch (err) { next(err); }
});

router.post("/logout", requireAuth, requireCsrf, async (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("jether.sid", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
    res.json({ ok: true });
  });
});

router.post("/forgot-password", resetLimiter, requireCsrf, async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const user = emailOk(email) ? db.prepare("SELECT id,email FROM users WHERE email=?").get(email) : null;
    // Always return the same response to avoid revealing which emails have accounts.
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      db.prepare("INSERT INTO password_resets (user_id,token_hash,expires_at) VALUES (?,?,?)")
        .run(user.id, tokenHash, Date.now() + 30 * 60 * 1000);
      try { await sendResetEmail(user.email, token); }
      catch (mailErr) {
        db.prepare("DELETE FROM password_resets WHERE token_hash=?").run(tokenHash);
        throw mailErr;
      }
    }
    res.json({ message: "If an account exists for that email, password reset instructions have been sent." });
  } catch (err) { next(err); }
});

router.post("/reset-password", resetLimiter, requireCsrf, async (req, res, next) => {
  try {
    const token = typeof req.body.token === "string" ? req.body.token : "";
    const password = req.body.password;
    if (!/^[a-f0-9]{64}$/.test(token) || !passwordOk(password)) return res.status(400).json({ error: "Invalid reset link or password. Use at least 12 characters." });
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const reset = db.prepare("SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at>?").get(tokenHash, Date.now());
    if (!reset) return res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." });
    const hash = await bcrypt.hash(password, 12);
    const tx = db.transaction(() => {
      // Claim the reset token inside the transaction so concurrent requests cannot reuse it.
      const claimed = db.prepare("UPDATE password_resets SET used_at=datetime('now') WHERE id=? AND used_at IS NULL AND expires_at>?")
        .run(reset.id, Date.now());
      if (claimed.changes !== 1) return false;
      db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(hash, reset.user_id);
      db.prepare("UPDATE password_resets SET used_at=datetime('now') WHERE user_id=? AND used_at IS NULL").run(reset.user_id);
      return true;
    });
    if (!tx()) return res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." });
    res.json({ message: "Password updated. You can now sign in." });
  } catch (err) { next(err); }
});

router.get("/admin/users", requireAuth, requireAdmin, (req, res) => {
  const users = db.prepare("SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC").all();
  res.json({ users });
});

module.exports = { router, requireAuth, requireAdmin };
