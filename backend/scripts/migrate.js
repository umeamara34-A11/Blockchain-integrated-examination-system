// Runs every file in backend/migrations/ once, in name order. Safe to re-run.
//   npm run migrate
// A migration is a file exporting: async function up(db) { ... }  (db = mysql2 pool)
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const db = require("../config/db");

async function hasColumn(table, column) {
    const [r] = await db.query(
        "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?", [table, column]);
    return r.length > 0;
}
const helpers = { hasColumn,
    async addColumn(table, column, ddl) { if (!(await hasColumn(table, column))) await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${ddl}`); } };

(async () => {
    await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(150) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
    const dir = path.join(__dirname, "..", "migrations");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).sort();
    for (const f of files) {
        const [done] = await db.query("SELECT 1 FROM schema_migrations WHERE name = ?", [f]);
        if (done.length) { console.log("skip ", f); continue; }
        await require(path.join(dir, f)).up(db, helpers);
        await db.query("INSERT INTO schema_migrations (name) VALUES (?)", [f]);
        console.log("applied", f);
    }
    await db.end();
})().catch(async (e) => { console.error("Migration failed:", e.message); try { await db.end(); } catch (_) {} process.exit(1); });
