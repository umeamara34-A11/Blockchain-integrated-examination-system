// Use ONLY after you restore an older database backup (the saved anchor then looks "too new").
//   node scripts\resetAnchor.js
// It deletes the anchor file, then saves a new one from the current database, if the ledger is intact.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { checkChainRows, saveAnchor } = require("../services/securityService");

(async () => {
    const file = path.join(__dirname, "..", "anchors", "ledger_anchor.json");
    // look at the chain itself (verifyChain would also fail because the anchor is old)
    const [rows] = await db.query(
        `SELECT tx_id, tx_hash, document_type, reference_id, document_hash, block_number, submitted_by, signer_key_fp, action
         FROM blockchain_transactions WHERE network = 'LocalHashChain' ORDER BY tx_id`);
    if (!checkChainRows(rows).intact) {
        console.log("The ledger itself is broken, so the anchor was NOT reset. Do not hide this; find out why.");
        await db.end(); process.exit(1);
    }
    if (fs.existsSync(file)) fs.unlinkSync(file);
    console.log("Anchor saved:", await saveAnchor());
    await db.end();
})().catch(async (e) => { console.error(e.message); try { await db.end(); } catch (_) {} process.exit(1); });
