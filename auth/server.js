require("dotenv").config();
const path = require("node:path");
const fs = require("node:fs");
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const helmet = require("helmet");
const { router: authRoutes, requireAuth } = require("./routes");

const projectRoot = path.resolve(__dirname, "..");
const templatesDir = path.join(projectRoot, "templates");
const publicDir = path.join(__dirname, "public");
const databasePath = path.resolve(process.env.DATABASE_PATH || "./data/jether-auth.sqlite");
const dataDir = path.dirname(databasePath);
fs.mkdirSync(dataDir, { recursive: true });

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error("SESSION_SECRET is required and must be at least 32 characters. Copy .env.example to .env and set it.");
}
const app = express();
const isProduction = process.env.NODE_ENV === "production";
if (isProduction) app.set("trust proxy", 1);

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false, referrerPolicy: { policy: "no-referrer" } }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));

app.use(session({
  name: "jether.sid",
  secret: process.env.SESSION_SECRET,
  store: new SQLiteStore({ db: "sessions.sqlite", dir: dataDir }),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 8,
    path: "/"
  }
}));

app.use("/api/auth", authRoutes);
app.use("/auth", express.static(publicDir, { extensions: ["html"] }));

// Public template gallery and previews. Individual templates remain static/public.
app.get("/", (_req, res) => {
  let templates = [];
  try {
    templates = fs.readdirSync(templatesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => {
        try {
          const config = JSON.parse(fs.readFileSync(path.join(templatesDir, entry.name, "template.json"), "utf8"));
          return { slug: entry.name, name: config.name || entry.name, description: config.description || "Customize this responsive website starter.", category: config.category || "website" };
        } catch { return null; }
      })
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.error("Unable to load template gallery:", error);
  }
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const cards = templates.map((item) => `
    <article class="card">
      <a class="preview" href="/templates/${encodeURIComponent(item.slug)}/" aria-label="Preview ${escapeHtml(item.name)}">
        <img src="/templates/${encodeURIComponent(item.slug)}/thumb.webp" alt="${escapeHtml(item.name)} preview" loading="lazy" onerror="this.style.display='none'">
        <span>Open template <b aria-hidden="true">↗</b></span>
      </a>
      <div class="card-copy"><small>${escapeHtml(item.category)}</small><h2>${escapeHtml(item.name)}</h2><p>${escapeHtml(item.description)}</p><a class="text-link" href="/templates/${encodeURIComponent(item.slug)}/">Preview website →</a></div>
    </article>`).join("");
  res.type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101715"><meta name="description" content="Explore 17 customizable responsive website templates by Jether Studio."><title>Jether Studio — Website Templates</title><style>
    :root{color-scheme:dark;--bg:#101715;--panel:#18221f;--mint:#9bebd0;--muted:#aab8b2;--line:#2b3934}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 80% 0%,#1c3a30 0,transparent 38%),var(--bg);color:#f3f7f5;font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}a{color:inherit}.wrap{width:min(1180px,calc(100% - 40px));margin:auto}.top{display:flex;justify-content:space-between;align-items:center;padding:24px 0;border-bottom:1px solid var(--line)}.brand{font-weight:800;letter-spacing:.04em}.brand i{display:inline-block;width:10px;height:10px;background:var(--mint);border-radius:3px;margin-right:10px}.top nav{display:flex;gap:20px;align-items:center}.top nav a{text-decoration:none;color:var(--muted);font-size:14px}.top nav .login{border:1px solid #527568;border-radius:999px;padding:8px 15px;color:var(--mint)}header{padding:78px 0 48px;max-width:760px}header .eyebrow{color:var(--mint);font-size:12px;font-weight:800;letter-spacing:.18em;text-transform:uppercase}h1{font-size:clamp(42px,7vw,76px);line-height:1.02;letter-spacing:-.055em;margin:16px 0}header p{color:var(--muted);font-size:18px;max-width:650px}.meta{color:var(--mint);font-size:13px;margin-top:25px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:22px;padding:10px 0 80px}.card{overflow:hidden;background:var(--panel);border:1px solid var(--line);border-radius:18px}.preview{height:190px;display:block;position:relative;background:linear-gradient(135deg,#243a32,#111a17);overflow:hidden}.preview img{width:100%;height:100%;object-fit:cover;transition:transform .35s}.preview:hover img{transform:scale(1.04)}.preview span{position:absolute;right:12px;bottom:12px;background:#101715e8;color:var(--mint);padding:7px 11px;border-radius:99px;font-size:12px}.card-copy{padding:18px}.card-copy small{color:var(--mint);text-transform:uppercase;letter-spacing:.12em;font-size:10px}.card-copy h2{font-size:19px;line-height:1.25;margin:7px 0}.card-copy p{color:var(--muted);font-size:13px;min-height:62px;margin:0 0 14px}.text-link{color:var(--mint);font-size:13px;text-decoration:none;font-weight:700}.foot{border-top:1px solid var(--line);padding:24px 0 40px;color:var(--muted);font-size:12px}@media(max-width:600px){.top nav a:not(.login){display:none}header{padding:54px 0 30px}.wrap{width:min(100% - 28px,1180px)}}
    </style></head><body><div class="wrap"><div class="top"><div class="brand"><i></i>JETHER STUDIO</div><nav><a href="#templates">Templates</a><a href="/AUTHENTICATION.md">Auth guide</a><a class="login" href="/auth/login.html">Account login</a></nav></div><header><div class="eyebrow">17 customizable website starters</div><h1>Build a better web presence.</h1><p>Explore the Jether Studio collection. Preview a design, open its folder, and customize the copy, colors, images, and sections for your next project.</p><div class="meta">MINT GREEN · MATTE CHARCOAL · RESPONSIVE HTML</div></header><main id="templates" class="grid">${cards || "<p>No templates found. Check the templates folder.</p>"}</main><footer class="foot">© ${new Date().getFullYear()} Jether Studio · Template licenses and attribution notices are retained in each template folder.</footer></div></body></html>`);
});
app.use("/templates", express.static(templatesDir, { extensions: ["html"], index: "index.html", fallthrough: true }));
app.get("/account", requireAuth, (req, res) => res.sendFile(path.join(publicDir, "account.html")));
app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("/AUTHENTICATION.md", (_req, res) => res.sendFile(path.join(projectRoot, "AUTHENTICATION.md")));
app.use((_req, res) => res.status(404).type("text").send("Page not found"));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Jether Studio auth server listening on http://localhost:${port}`));
