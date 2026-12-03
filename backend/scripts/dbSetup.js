// One-command database setup. Idempotent.
//   npm run db:setup            create DB if missing, import base schema if empty, run migrations
//   npm run db:setup -- --demo  also seed demo users and the curriculum
// Use DB_NAME=some_scratch_db to target another database.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");
const SQL_FILE = path.join(root, "..", "Database", "blockchain_exam_system_full.sql");
const dbName = process.env.DB_NAME;
const demo = process.argv.includes("--demo");

function run(script, args = []) {
    console.log(`\n> node scripts/${script} ${args.join(" ")}`);
    const r = spawnSync(process.execPath, [path.join(__dirname, script), ...args], { cwd: root, stdio: "inherit", env: process.env });
    if (r.status !== 0) { console.error(`${script} failed`); process.exit(r.status || 1); }
}

// Split a dump into statements, honouring "DELIMITER" lines (used for triggers).
function splitSql(text) {
    const out = []; let delim = ";"; let buf = "";
    for (const line of text.split(/\r?\n/)) {
        const m = line.match(/^\s*DELIMITER\s+(\S+)\s*$/i);
        if (m) { delim = m[1]; continue; }
        buf += line + "\n";
        if (buf.trimEnd().endsWith(delim)) {
            const stmt = buf.trimEnd().slice(0, -delim.length).trim();
            if (stmt) out.push(stmt);
            buf = "";
        }
    }
    if (buf.trim()) out.push(buf.trim());
    return out.map((s) => s.replace(/^--.*$/gm, "").trim()).filter(Boolean);
}

(async () => {
    if (!dbName || !/^[A-Za-z0-9_]+$/.test(dbName)) { console.error("DB_NAME is missing or invalid"); process.exit(1); }
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST || "localhost", port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER, password: process.env.DB_PASSWORD
    });
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4`);
    await conn.query(`USE \`${dbName}\``);
    const [tables] = await conn.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = ? AND table_name <> 'schema_migrations'", [dbName]);
    if (tables[0].n === 0) {
        console.log(`Database ${dbName} is empty: importing base schema`);
        if (!fs.existsSync(SQL_FILE)) { console.error("Missing " + SQL_FILE); process.exit(1); }
        for (const stmt of splitSql(fs.readFileSync(SQL_FILE, "utf8"))) {
            if (/^USE\s/i.test(stmt)) continue;   // stay on the target database
            await conn.query(stmt);
        }
        console.log("Base schema imported");
    } else {
        console.log(`Database ${dbName} already has ${tables[0].n} tables: skipping import`);
    }
    await conn.end();

    run("migrate.js");
    run("securityMigrate.js", ["--skip-backup"]);
    if (demo) { run("seedDemo.js"); run("loadCurriculum.js"); }
    console.log("\nDatabase setup complete.");
})().catch((e) => { console.error("db:setup failed:", e.message); process.exit(1); });
