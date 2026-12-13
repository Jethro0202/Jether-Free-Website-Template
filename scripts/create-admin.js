require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("../auth/db");
(async () => {
  const [name, emailArg, password] = process.argv.slice(2);
  const email = (emailArg || "").trim().toLowerCase();
  if (!name || name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 12) {
    console.error('Usage: npm run create-admin -- "Admin Name" admin@example.com "A-strong-password-12+"');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  try {
    db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')").run(name.trim(), email, hash);
    console.log(`Administrator account created for ${email}`);
  } catch (err) {
    if (String(err.code).startsWith("SQLITE_CONSTRAINT")) console.error("That email already has an account.");
    else throw err;
    process.exitCode = 1;
  } finally { db.close(); }
})();
