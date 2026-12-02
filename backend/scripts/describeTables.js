// Prints the columns of a few tables, using the same login as the app
const fs = require("fs");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");

// Read .env and find the database settings by name
const env = dotenv.parse(fs.readFileSync(".env"));

function find(word) {
    const key = Object.keys(env).find((k) => k.toUpperCase().includes(word));
    return key ? env[key] : undefined;
}

const tables = [
    "attendance_records",
    "invigilator_assignments",
    "audit_logs",
    "verification_logs",
    "exam_schedules",
    "users"
];

async function run() {
    const db = await mysql.createConnection({
        host: find("HOST") || "localhost",
        user: find("USER") || "root",
        password: find("PASS"),
        database: find("DATABASE") || find("NAME") || "blockchain_exam_system"
    });

    console.log("===COLUMNS===");
    for (const t of tables) {
        const [cols] = await db.query("DESCRIBE " + t);
        console.log("-- " + t);
        cols.forEach((c) => console.log(c.Field + " | " + c.Type + " | " + c.Key));
    }

    await db.end();
}

run().catch((err) => console.log("ERROR: " + err.message));