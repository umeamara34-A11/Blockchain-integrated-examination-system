// Protects a paper that was submitted before the security layer existed:
// fingerprint, faculty signature (questions included), AES encryption and a ledger record.
//   node scripts/protectLegacyPaper.js        lists the papers that are not protected yet
//   node scripts/protectLegacyPaper.js 1      protects paper 1 (only a Pending paper can be protected)
require("dotenv").config();
const fs = require("fs");
const db = require("../config/db");
const c = require("../utils/crypto");
const sec = require("../services/securityService");

const show = (r) => {
    if (r.legacy) return "NOT PROTECTED (no fingerprint, signature or encryption)";
    return Object.entries(r.checks).map(([k, v]) => k + ": " + v).join("\n    ");
};

(async () => {
    const id = Number(process.argv[2]);

    if (!id) {
        const [rows] = await db.query(
            "SELECT paper_id, course_code, exam_type, status FROM faculty_exam_papers WHERE paper_hash IS NULL ORDER BY paper_id");
        console.log("Papers that are not protected yet:");
        if (rows.length === 0) console.log("  none, every paper is protected");
        rows.forEach((r) => console.log("  paper " + r.paper_id + "  " + r.course_code + " " + r.exam_type +
            "  [" + r.status + "]" + (r.status === "Pending" ? "   <- can be protected now" : "   (already decided without a signature, so it cannot be upgraded)")));
        console.log("\nProtect one with:  node scripts\\protectLegacyPaper.js <paper number>");
        await db.end();
        return;
    }

    const [papers] = await db.query(
        "SELECT paper_id, faculty_id, file_path, status, paper_hash FROM faculty_exam_papers WHERE paper_id = ?", [id]);
    const p = papers[0];
    if (!p) throw new Error("Paper " + id + " does not exist");
    if (p.paper_hash) throw new Error("Paper " + id + " is already protected");
    if (p.status !== "Pending") {
        throw new Error("Paper " + id + " is " + p.status + ". Its decision has no signature, so it cannot be upgraded. Submit the paper again instead.");
    }
    if (!p.file_path || !fs.existsSync(p.file_path)) throw new Error("The paper's file is missing from the uploads folder");
    if (fs.readFileSync(p.file_path).subarray(0, 5).toString() !== "%PDF-") throw new Error("The stored file is not a plain PDF, so nothing was changed");

    console.log("BEFORE, paper " + id + ":\n    " + show(await sec.verifyPaperIntegrity(id)));

    // A plain copy is kept only until the protection has succeeded, so a failure can be undone
    const backup = p.file_path + ".orig";
    fs.copyFileSync(p.file_path, backup);
    const hash = c.sha256File(p.file_path);
    try {
        await db.query("UPDATE faculty_exam_papers SET paper_hash = ? WHERE paper_id = ?", [hash, id]);
        await sec.recordSubmission(id, p.faculty_id, hash);   // sign, encrypt and record on the ledger
        fs.unlinkSync(backup);
    } catch (error) {
        fs.copyFileSync(backup, p.file_path);
        fs.unlinkSync(backup);
        await db.query("UPDATE faculty_exam_papers SET paper_hash = NULL, encryption_iv = NULL, faculty_signature = NULL, blockchain_tx_id = NULL WHERE paper_id = ?", [id]);
        throw new Error("Protection failed and was undone: " + error.message);
    }
    await sec.auditLog(p.faculty_id, "LEGACY_PAPER_PROTECTED", "Paper", id,
        "Fingerprinted, signed, encrypted and recorded from this moment on");

    const after = await sec.verifyPaperIntegrity(id);
    console.log("\nAFTER, paper " + id + ":  verified = " + after.verified + ", encrypted = " + after.encrypted + "\n    " + show(after));
    console.log("\nThe paper is protected from this moment on. The system cannot prove what the file looked like before now.");
    console.log("Next: the HOD can now review it, and the review is signed and recorded.");
    await db.end();
})().catch((e) => { console.error("Stopped: " + e.message); process.exit(1); });
