// Brings an older database (Database/blockchain_exam_system_full.sql) up to what the code expects.
exports.up = async (db, h) => {
    await h.addColumn("users", "token_version", "INT NOT NULL DEFAULT 0");
    await h.addColumn("users", "failed_attempts", "INT NOT NULL DEFAULT 0");
    await h.addColumn("users", "locked_until", "DATETIME NULL");
    await h.addColumn("blockchain_transactions", "signer_key_fp", "CHAR(64) NULL");
    await h.addColumn("blockchain_transactions", "action", "VARCHAR(20) NULL");
    await h.addColumn("student_results", "paper_id", "INT NULL");
    await h.addColumn("student_results", "obtained_marks", "DECIMAL(6,2) NULL");
    await h.addColumn("student_results", "result_status", "VARCHAR(10) NULL");
    await db.query("ALTER TABLE student_results MODIFY course_id INT NULL, MODIFY semester_id INT NULL, MODIFY marks_obtained DECIMAL(6,2) NULL, MODIFY total_marks DECIMAL(6,2) NULL");
    await db.query(`CREATE TABLE IF NOT EXISTS chain_receipts (
        receipt_id INT AUTO_INCREMENT PRIMARY KEY, paper_id INT NOT NULL, action VARCHAR(20) NOT NULL,
        eth_tx_hash CHAR(66) NOT NULL, eth_block BIGINT NOT NULL, contract_address CHAR(42) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY idx_receipt_paper (paper_id))`);
    // append-only triggers are installed by scripts/securityMigrate.js
};
