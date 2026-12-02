// Optional: encrypts papers that were submitted before AES was added (e.g. paper 6).
// Only touches papers whose file still matches its stored hash. Safe to run twice.
// Run from D:\FYP\backend:  node scripts/encryptExistingPapers.js
require("dotenv").config();
const fs = require("fs");
const db = require("../config/db");
const { encryptFileInPlace } = require("../services/securityService");
const { sha256File } = require("../utils/crypto");

(async () => {
    const [rows] = await db.query(
        `SELECT paper_id, file_path, paper_hash FROM faculty_exam_papers
         WHERE paper_hash IS NOT NULL AND encryption_iv IS NULL`);
    let done = 0, skipped = 0;
    for (const p of rows) {
        if (!p.file_path || !fs.existsSync(p.file_path) || sha256File(p.file_path) !== p.paper_hash) {
            console.log(`Skipped paper ${p.paper_id} (file missing or does not match its hash)`);
            skipped++;
            continue;
        }
        const iv = encryptFileInPlace(p.file_path, p.paper_hash);
        await db.query("UPDATE faculty_exam_papers SET encryption_iv = ? WHERE paper_id = ?", [iv, p.paper_id]);
        console.log(`Encrypted paper ${p.paper_id}`);
        done++;
    }
    console.log(`Done: ${done} encrypted, ${skipped} skipped.`);
    await db.end();
})().catch(e => { console.error("Failed:", e.message); process.exit(1); });
