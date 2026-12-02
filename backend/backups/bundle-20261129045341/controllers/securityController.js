const fs = require("fs");
const db = require("../config/db");
const c = require("../utils/crypto");
const { verifyPaperIntegrity, readPaperPlain, auditLog } = require("../services/securityService");

async function loadOwnedPaper(req, res, columns) {
    const [rows] = await db.query(
        `SELECT ${columns} FROM faculty_exam_papers WHERE paper_id = ?`, [req.params.paper_id]);
    if (rows.length === 0) { res.status(404).json({ message: "Paper not found" }); return null; }
    if (req.user.role_id === 2 && rows[0].faculty_id !== req.user.user_id) {
        res.status(403).json({ message: "You can only open your own papers" });
        return null;
    }
    // [hardening] exam cell may only open papers that are already approved
    if (req.user.role_id === 4 && rows[0].status !== undefined &&
        !["Approved", "Scheduled"].includes(rows[0].status)) {
        res.status(403).json({ message: "Exam Cell can only open approved papers" });
        return null;
    }
    return rows[0];
}

// GET /api/papers/:paper_id/verify  - is this paper unchanged and properly signed?
const verifyPaper = async (req, res) => {
    try {
        const paper = await loadOwnedPaper(req, res, "faculty_id");
        if (!paper) return;
        const result = await verifyPaperIntegrity(req.params.paper_id);
        await auditLog(req.user.user_id, "PAPER_VERIFIED", "Paper", Number(req.params.paper_id),
            `verified=${result.verified}`, req.ip);
        res.json({ success: true, ...result });
    } catch (e) {
        console.error("Verify error:", e.message);
        res.status(500).json({ message: "Failed to verify paper" });
    }
};

// GET /api/papers/:paper_id/download  - the PDF, decrypted, only if it is unchanged
const downloadPaper = async (req, res) => {
    try {
        const p = await loadOwnedPaper(req, res, "paper_id, faculty_id, file_path, paper_hash, encryption_iv, status");
        if (!p) return;
        if (!p.file_path || !fs.existsSync(p.file_path)) {
            return res.status(404).json({ message: "Paper file is missing on the server" });
        }
        let pdf;
        try { pdf = readPaperPlain(p); }
        catch { return res.status(409).json({ message: "Paper file was modified. Download blocked." }); }
        if (p.paper_hash && c.sha256(pdf) !== p.paper_hash) {
            return res.status(409).json({ message: "Paper file was modified. Download blocked." });
        }
        await auditLog(req.user.user_id, "PAPER_DOWNLOADED", "Paper", p.paper_id, "PDF opened", req.ip);
        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="paper-${p.paper_id}.pdf"`,
            "Cache-Control": "no-store",
        });
        res.send(pdf);
    } catch (e) {
        console.error("Download error:", e.message);
        res.status(500).json({ message: "Failed to open paper" });
    }
};

module.exports = { verifyPaper, downloadPaper };
