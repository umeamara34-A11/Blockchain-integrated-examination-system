// Checks the REAL database and files (read-only; the trigger tests are rolled back).
//   node scripts\securityDbCheck.js
// Shows: protections installed, ledger + anchor, every paper's security check, plain PDFs in uploads.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { verifyChain, checkAnchor, verifyPaperIntegrity } = require("../services/securityService");

let passed = 0, failed = 0;
const check = (name, cond, extra) => {
    if (cond) { passed++; console.log("  PASS  " + name); }
    else { failed++; console.log("  FAIL  " + name + (extra ? "  -> " + extra : "")); }
};

// A no-change update inside a transaction that is always rolled back.
// If the trigger exists the database refuses it; if not, nothing changes anyway.
async function triggerBlocks(sql, params) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        try { await conn.query(sql, params); return false; }
        catch (e) { return e.sqlState === "45000" || /45000|append-only|cannot be/.test(e.message); }
    } finally {
        try { await conn.rollback(); } catch (_) { /* ignore */ }
        conn.release();
    }
}

(async () => {
    console.log("\n== Protections in the database ==");
    const [bc] = await db.query("SELECT tx_id FROM blockchain_transactions ORDER BY tx_id LIMIT 1");
    if (bc.length) {
        check("ledger blocks cannot be edited", await triggerBlocks("UPDATE blockchain_transactions SET tx_hash = tx_hash WHERE tx_id = ?", [bc[0].tx_id]));
        check("ledger blocks cannot be deleted", await triggerBlocks("DELETE FROM blockchain_transactions WHERE tx_id = ?", [bc[0].tx_id]));
    } else console.log("  (no ledger blocks yet)");
    const [pp] = await db.query("SELECT paper_id FROM faculty_exam_papers WHERE paper_hash IS NOT NULL LIMIT 1");
    if (pp.length) check("a paper fingerprint cannot be changed", await triggerBlocks("UPDATE faculty_exam_papers SET paper_hash = REPEAT('0', 64) WHERE paper_id = ?", [pp[0].paper_id]));
    const [uk] = await db.query("SELECT key_id FROM user_keys LIMIT 1");
    if (uk.length) {
        check("a signing key cannot be replaced", await triggerBlocks("UPDATE user_keys SET public_key = 'x' WHERE key_id = ?", [uk[0].key_id]));
        check("a signing key cannot be deleted", await triggerBlocks("DELETE FROM user_keys WHERE key_id = ?", [uk[0].key_id]));
    }
    const [al] = await db.query("SELECT log_id FROM audit_logs ORDER BY log_id LIMIT 1");
    if (al.length) check("audit entries cannot be edited", await triggerBlocks("UPDATE audit_logs SET details = details WHERE log_id = ?", [al[0].log_id]));

    const [cr] = await db.query("SELECT receipt_id FROM chain_receipts LIMIT 1").catch(() => [[]]);
    if (cr.length) check("blockchain receipts cannot be edited", await triggerBlocks("UPDATE chain_receipts SET action = action WHERE receipt_id = ?", [cr[0].receipt_id]));

    console.log("\n== Smart contract (real blockchain) ==");
    const chainService = require("../services/chainService");
    if (!chainService.isEnabled()) console.log("  OFF   CHAIN_ENABLED is not true in .env (local ledger only)");
    else {
        try {
            await chainService.getRecords(0);
            check("blockchain reachable, contract " + chainService.contractAddress(), true);
        } catch (e) { check("blockchain reachable", false, e.message); }
    }

    console.log("\n== Ledger and anchor ==");
    const chain = await verifyChain(db);
    check("ledger chain is intact (" + chain.checked + " blocks)", chain.intact, chain.reason || ("broken at tx " + chain.broken_at_tx_id));
    const anchor = await checkAnchor(db);
    check("anchor file matches the database", anchor.ok && anchor.status === "matches", anchor.reason || anchor.status);

    console.log("\n== Every paper ==");
    const [papers] = await db.query("SELECT paper_id, status FROM faculty_exam_papers ORDER BY paper_id");
    for (const p of papers) {
        const r = await verifyPaperIntegrity(p.paper_id);
        if (r.legacy) { console.log("  OLD   paper #" + p.paper_id + " (" + p.status + ") has no fingerprint: cannot be approved or released"); continue; }
        const bad = Object.entries(r.checks).filter(([, v]) => v === false).map(([k]) => k);
        const line = "paper #" + p.paper_id + " (" + p.status + ")" + (r.warnings.length ? "  [older format: key not pinned]" : "") +
            (r.checks.blockchain_matches === true ? "  [on blockchain]" : "");
        if (r.verified) console.log("  PASS  " + line);
        else console.log("  FAIL  " + line + "  -> " + bad.join(", "));
    }

    console.log("\n== PDF files in uploads ==");
    const folder = path.join(__dirname, "..", "uploads");
    const [rows] = await db.query("SELECT paper_id, file_path, encryption_iv FROM faculty_exam_papers");
    const byName = new Map(rows.map(r => [path.basename(String(r.file_path || "").replace(/\\/g, "/")), r]));
    let plain = 0, orphan = 0;
    for (const f of fs.existsSync(folder) ? fs.readdirSync(folder) : []) {
        const head = Buffer.alloc(5);
        const fd = fs.openSync(path.join(folder, f), "r"); fs.readSync(fd, head, 0, 5, 0); fs.closeSync(fd);
        const isPlain = head.toString("latin1") === "%PDF-";
        const row = byName.get(f);
        if (!row) { orphan++; console.log("  ORPHAN " + f + (isPlain ? "  (plain PDF, no paper uses it)" : "")); }
        else if (isPlain) { plain++; console.log("  PLAIN  " + f + "  (paper #" + row.paper_id + ", not encrypted)"); }
    }
    check("no readable PDF is left in uploads", plain === 0 && orphan === 0, plain + " plain, " + orphan + " orphan");
    if (orphan) console.log("  To delete orphan files:  node scripts\\securityDbCheck.js --delete-orphans");
    if (process.argv.includes("--delete-orphans")) {
        for (const f of fs.readdirSync(folder)) {
            if (!byName.has(f)) { fs.unlinkSync(path.join(folder, f)); console.log("  deleted " + f); }
        }
    }

    console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
    await db.end();
    process.exit(failed ? 1 : 0);
})().catch(async (e) => { console.error("Check failed:", e.message); try { await db.end(); } catch (_) {} process.exit(1); });
