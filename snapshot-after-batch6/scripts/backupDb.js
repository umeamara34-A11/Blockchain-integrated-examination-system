// Saves a copy of the whole database.   Run:  node scripts\backupDb.js
// Keeps the 14 newest copies in backups\db\. Uses the DB_* values from .env.
// Also copy your .env file somewhere safe: without KEY_SECRET the encrypted
// papers and signing keys in these backups cannot be opened.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const dumpTool = process.env.MYSQLDUMP_PATH ||
    "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe";
const folder = path.join(__dirname, "..", "backups", "db");
fs.mkdirSync(folder, { recursive: true });

const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const file = path.join(folder, process.env.DB_NAME + "-" + stamp + ".sql");

const result = spawnSync(dumpTool, [
    "-h", process.env.DB_HOST || "localhost",
    "-P", String(process.env.DB_PORT || 3306),
    "-u", process.env.DB_USER,
    "--single-transaction", "--routines", "--triggers",
    "--result-file=" + file,
    process.env.DB_NAME
], { env: { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD || "" }, encoding: "utf8" });

if (result.error || result.status !== 0) {
    console.error("Backup failed.");
    console.error(result.error ? result.error.message : result.stderr);
    console.error("If mysqldump is in another folder, add MYSQLDUMP_PATH=... to .env");
    try { fs.unlinkSync(file); } catch (e) { /* nothing to remove */ }
    process.exit(1);
}

// keep only the newest 14 backups
const old = fs.readdirSync(folder).filter((f) => f.endsWith(".sql")).sort().reverse().slice(14);
old.forEach((f) => fs.unlinkSync(path.join(folder, f)));

console.log("Backup saved: " + path.relative(path.join(__dirname, ".."), file));
console.log("Size: " + Math.round(fs.statSync(file).size / 1024) + " KB");