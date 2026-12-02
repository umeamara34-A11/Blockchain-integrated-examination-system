// Prepares the database for pack 7 (safe to run more than once).
//   node scripts\securityMigrate.js
// 1) saves a database backup   2) adds two columns to blockchain_transactions
// 3) adds protection triggers  4) checks the ledger and saves the first anchor file
require("dotenv").config();
const path = require("path");
const { spawnSync } = require("child_process");
const db = require("../config/db");

async function hasColumn(table, column) {
    const [r] = await db.query(
        `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`, [table, column]);
    return r[0].n > 0;
}
async function hasTrigger(name) {
    const [r] = await db.query(
        `SELECT COUNT(*) AS n FROM information_schema.TRIGGERS
         WHERE TRIGGER_SCHEMA = DATABASE() AND TRIGGER_NAME = ?`, [name]);
    return r[0].n > 0;
}

// Receipts of the smart-contract transactions (pack 8)
const RECEIPTS_TABLE = `CREATE TABLE IF NOT EXISTS chain_receipts (
    receipt_id INT AUTO_INCREMENT PRIMARY KEY,
    paper_id INT NOT NULL,
    action VARCHAR(20) NOT NULL,
    eth_tx_hash CHAR(66) NOT NULL,
    eth_block BIGINT NOT NULL,
    contract_address CHAR(42) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_receipt_paper (paper_id)
)`;

// Triggers make the database itself refuse the edits that would break the security
const TRIGGERS = [
    ["trg_bc_no_update",
     `CREATE TRIGGER trg_bc_no_update BEFORE UPDATE ON blockchain_transactions FOR EACH ROW
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'blockchain_transactions is append-only: updates are not allowed'`],
    ["trg_bc_no_delete",
     `CREATE TRIGGER trg_bc_no_delete BEFORE DELETE ON blockchain_transactions FOR EACH ROW
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'blockchain_transactions is append-only: deletes are not allowed'`],
    ["trg_papers_hash_locked",
     `CREATE TRIGGER trg_papers_hash_locked BEFORE UPDATE ON faculty_exam_papers FOR EACH ROW
      BEGIN
        IF OLD.paper_hash IS NOT NULL AND NOT (NEW.paper_hash <=> OLD.paper_hash) THEN
          SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'paper_hash cannot be changed after submission';
        END IF;
      END`],
    ["trg_keys_locked",
     `CREATE TRIGGER trg_keys_locked BEFORE UPDATE ON user_keys FOR EACH ROW
      BEGIN
        IF NOT (NEW.public_key <=> OLD.public_key) OR NOT (NEW.private_key_encrypted <=> OLD.private_key_encrypted) THEN
          SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'signing keys cannot be changed (add a new key instead)';
        END IF;
      END`],
    ["trg_receipts_no_update",
     `CREATE TRIGGER trg_receipts_no_update BEFORE UPDATE ON chain_receipts FOR EACH ROW
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'chain_receipts is append-only: updates are not allowed'`],
    ["trg_receipts_no_delete",
     `CREATE TRIGGER trg_receipts_no_delete BEFORE DELETE ON chain_receipts FOR EACH ROW
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'chain_receipts is append-only: deletes are not allowed'`],
    ["trg_keys_no_delete",
     `CREATE TRIGGER trg_keys_no_delete BEFORE DELETE ON user_keys FOR EACH ROW
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'signing keys cannot be deleted'`],
];

(async () => {
    console.log("\n== Pack 7 database setup ==");

    // 1) backup first
    if (process.argv.includes("--skip-backup")) {
        console.log("1) Backup skipped (--skip-backup)");
    } else {
        console.log("1) Saving a database backup...");
        const r = spawnSync(process.execPath, [path.join(__dirname, "backupDb.js")], { encoding: "utf8" });
        process.stdout.write(r.stdout || "");
        if (r.status !== 0) {
            console.log(r.stderr || "");
            console.log("Backup failed, so nothing was changed. Fix the backup first (see message above).");
            process.exit(1);
        }
    }

    // 2) columns
    console.log("2) Ledger columns");
    if (!(await hasColumn("blockchain_transactions", "signer_key_fp"))) {
        await db.query("ALTER TABLE blockchain_transactions ADD COLUMN signer_key_fp CHAR(64) NULL AFTER submitted_by");
        console.log("   added signer_key_fp");
    } else console.log("   signer_key_fp already there");
    if (!(await hasColumn("blockchain_transactions", "action"))) {
        await db.query("ALTER TABLE blockchain_transactions ADD COLUMN action VARCHAR(20) NULL AFTER signer_key_fp");
        console.log("   added action");
    } else console.log("   action already there");

    await db.query(RECEIPTS_TABLE);
    console.log("   chain_receipts table ready");

    // 3) triggers
    console.log("3) Protection triggers");
    for (const [name, sql] of TRIGGERS) {
        if (await hasTrigger(name)) { console.log("   " + name + " already there"); continue; }
        await db.query(sql);
        console.log("   created " + name);
    }

    // 4) ledger + anchor
    console.log("4) Ledger check and anchor");
    const { verifyChain, saveAnchor, checkAnchor } = require("../services/securityService");
    const chain = await verifyChain(db);
    console.log("   ledger intact: " + chain.intact + " (" + chain.checked + " blocks)" + (chain.reason ? "  " + chain.reason : ""));
    if (chain.intact) {
        const saved = await saveAnchor();
        const a = await checkAnchor(db);
        console.log("   anchor saved: " + saved + "  (" + a.status + ", newest block " + a.ledger_block + ")");
    } else {
        console.log("   The ledger is NOT intact, so no anchor was saved. Send me this output.");
    }

    // 5) papers that still need attention
    console.log("5) Papers that need attention");
    const [noEnc] = await db.query(
        "SELECT paper_id, status FROM faculty_exam_papers WHERE paper_hash IS NOT NULL AND encryption_iv IS NULL");
    const [noHash] = await db.query(
        "SELECT paper_id, status FROM faculty_exam_papers WHERE paper_hash IS NULL AND status IN ('Pending','Approved','Scheduled')");
    console.log("   with fingerprint but not encrypted: " + (noEnc.map(r => "#" + r.paper_id).join(", ") || "none"));
    if (noEnc.length) console.log("      -> run: node scripts\\encryptExistingPapers.js");
    console.log("   with no fingerprint (old, cannot be approved): " + (noHash.map(r => "#" + r.paper_id + " " + r.status).join(", ") || "none"));
    if (noHash.length) console.log("      -> reject them, or submit them again as new papers");

    console.log("\nDone. Now start the server and run:  node scripts\\securityDbCheck.js\n");
    await db.end();
})().catch(async (e) => {
    console.error("\nSetup failed:", e.message);
    try { await db.end(); } catch (_) { /* ignore */ }
    process.exit(1);
});
