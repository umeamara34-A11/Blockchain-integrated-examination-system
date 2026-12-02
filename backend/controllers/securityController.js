const fs = require("fs");
const db = require("../config/db");
const c = require("../utils/crypto");
const { verifyPaperIntegrity, readPaperPlain, auditLog } = require("../services/securityService");
const { hodSameDepartment } = require("../utils/department");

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
    // A HOD may only open papers of their own department
    if (req.user.role_id === 3 && !(await hodSameDepartment(req.user.user_id, rows[0].faculty_id))) {
        res.status(403).json({ message: "This paper belongs to another department" });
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
        // The Exam Cell gets the PDF only shortly before an exam and until it ends
        if (req.user.role_id === 4) {
            const hours = Number(process.env.PAPER_RELEASE_HOURS) || 2;
            const [open] = await db.query(
                `SELECT schedule_id FROM exam_schedules
                 WHERE paper_id = ?
                   AND TIMESTAMP(exam_date, start_time) <= DATE_ADD(NOW(), INTERVAL ? HOUR)
                   AND TIMESTAMP(exam_date, end_time) >= NOW()
                 LIMIT 1`,
                [p.paper_id, hours]
            );
            if (open.length === 0) {
                await auditLog(req.user.user_id, "PAPER_RELEASE_BLOCKED", "Paper", p.paper_id,
                    "Opened outside the release window", req.ip);
                return res.status(403).json({
                    message: "This paper is released to the Exam Cell only " + hours +
                             " hours before the exam starts, until it ends."
                });
            }
        }
        // The Exam Cell gets a paper only if its approval and file pass every security check
        if (req.user.role_id === 4) {
            const integrity = await verifyPaperIntegrity(p.paper_id);
            if (!integrity || !integrity.verified) {
                await auditLog(req.user.user_id, "PAPER_RELEASE_BLOCKED", "Paper", p.paper_id,
                    "Failed the security check", req.ip);
                return res.status(409).json({
                    message: "This paper failed its security check and cannot be released."
                });
            }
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
