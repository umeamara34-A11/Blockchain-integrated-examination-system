// Use this if the blockchain was switched off (CHAIN_ENABLED=false) while papers were submitted
// or approved. It writes the missing records to the contract, in order.
//   node scripts\syncChain.js
require("dotenv").config();
process.env.CHAIN_ENABLED = "true";
const db = require("../config/db");
const c = require("../utils/crypto");
const chain = require("../services/chainService");

(async () => {
    const [blocks] = await db.query(
        `SELECT tx_id, reference_id, signer_key_fp, action FROM blockchain_transactions
         WHERE document_type = 'Paper' AND action IS NOT NULL AND tx_id > ? ORDER BY tx_id`, [chain.firstTxId()]);
    let written = 0;
    for (const b of blocks) {
        const [[p]] = await db.query("SELECT paper_hash, faculty_signature FROM faculty_exam_papers WHERE paper_id = ?", [b.reference_id]);
        if (!p) continue;
        let signature = p.faculty_signature;
        if (b.action !== "Submitted") {
            const [rv] = await db.query("SELECT signature FROM paper_review_history WHERE paper_id = ? ORDER BY review_id DESC LIMIT 1", [b.reference_id]);
            signature = rv.length ? rv[0].signature : null;
        }
        const have = (await chain.getRecords(b.reference_id)).some(r => r.action === b.action);
        if (have || !signature) continue;
        const r = await chain.record(b.reference_id, p.paper_hash, c.sha256(signature), b.signer_key_fp, b.action);
        await db.query("INSERT INTO chain_receipts (paper_id, action, eth_tx_hash, eth_block, contract_address) VALUES (?,?,?,?,?)",
            [b.reference_id, b.action, r.txHash, r.blockNumber, r.contract]);
        console.log("written: paper " + b.reference_id + " " + b.action + " (block " + r.blockNumber + ")");
        written++;
    }
    console.log(written ? "Done, " + written + " records written." : "Nothing to sync. The blockchain is up to date.");
    await db.end();
})().catch(e => { console.error("Sync failed: " + e.message); process.exit(1); });
