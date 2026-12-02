// Prints what the blockchain holds for one paper (nice for the demo).
//   node scripts\chainShow.js 12
require("dotenv").config();
process.env.CHAIN_ENABLED = "true";
const chain = require("../services/chainService");
(async () => {
    const id = Number(process.argv[2]);
    if (!id) { console.log("Usage: node scripts\\chainShow.js <paper_id>"); process.exit(1); }
    console.log("Contract:", chain.contractAddress());
    const recs = await chain.getRecords(id);
    if (!recs.length) console.log("Paper " + id + " has no records on the blockchain.");
    recs.forEach((r, i) => {
        console.log(`\nRecord ${i + 1}: ${r.action}`);
        console.log("  time        :", r.time);
        console.log("  paper hash  :", r.docHash);
        console.log("  signature # :", r.sigHash);
        console.log("  signer key  :", r.keyFp);
        console.log("  written by  :", r.by);
    });
    process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
