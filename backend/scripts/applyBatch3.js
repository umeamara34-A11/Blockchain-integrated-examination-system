// Batch 3: paper, upload, audit and admin fixes. Run from the backend folder:  node scripts\applyBatch3.js
// 1) checks that every edit can be made (if not, NOTHING is changed)
// 2) backs up every file it will touch into backups\hardening-<time>\
// 3) writes the new files and edits the old ones
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

// ---------------------------------------------------------------
// Small edits to existing files.  find -> replace, find must appear once.
// "done" is a piece of text that is only there once the edit was made.
// ---------------------------------------------------------------
const edits = [
    // ---- paper submit / review ----
    { file: "controllers/paperController.js",
      find: "await saveQuestions(result.insertId, check.questions, check.clos);",
      done: "[hardening] do not leave a half-saved paper",
      replace:
`try {
            await saveQuestions(result.insertId, check.questions, check.clos);
        } catch (questionErr) {
            // [hardening] do not leave a half-saved paper behind
            await security.removePaper(result.insertId);
            throw questionErr;
        }` },
    { file: "controllers/paperController.js",
      find: "AND status = 'Pending'`,",
      done: "FOR UPDATE`,",
      replace: "AND status = 'Pending'\n             FOR UPDATE`," },
    { file: "controllers/paperController.js",
      find: "await connection.commit();",
      done: "\"PAPER_\" + status.toUpperCase()",
      replace:
`await connection.commit();
        await security.auditLog(reviewer_id, "PAPER_" + status.toUpperCase(), "Paper",
            Number(paper_id), review_comment ? String(review_comment).slice(0, 200) : "no comment", req.ip);` },

    // ---- upload safety ----
    { file: "routes/paperRoutes.js",
      find: "const upload = require(\"../middleware/uploadMiddleware\");",
      done: "require(\"../middleware/pdfCheck\")",
      replace:
`const upload = require("../middleware/uploadMiddleware");
const { cleanupFailedUpload, requirePdfContent } = require("../middleware/pdfCheck");` },
    { file: "routes/paperRoutes.js",
      find: "upload.single(\"paper\"),",
      done: "cleanupFailedUpload,\n",
      replace: "cleanupFailedUpload,\n    upload.single(\"paper\"),\n    requirePdfContent," },
    { file: "middleware/uploadMiddleware.js",
      find: "path.extname(file.originalname)",
      done: "\".pdf\"",
      replace: "\".pdf\"" },

    // ---- paper confidentiality ----
    { file: "routes/validationRoutes.js",
      find: "router.get(\"/papers/:paper_id/download\", authenticateUser, allowRoles(1, 2, 3, 4), downloadPaper);",
      done: "allowRoles(2, 3, 4), downloadPaper",
      replace: "router.get(\"/papers/:paper_id/download\", authenticateUser, allowRoles(2, 3, 4), downloadPaper);" },
    { file: "controllers/securityController.js",
      find: "\"paper_id, faculty_id, file_path, paper_hash, encryption_iv\"",
      done: "encryption_iv, status\"",
      replace: "\"paper_id, faculty_id, file_path, paper_hash, encryption_iv, status\"" },
    { file: "controllers/securityController.js",
      find: "return rows[0];",
      done: "[hardening] exam cell may only open",
      replace:
`// [hardening] exam cell may only open papers that are already approved
    if (req.user.role_id === 4 && rows[0].status !== undefined &&
        !["Approved", "Scheduled"].includes(rows[0].status)) {
        res.status(403).json({ message: "Exam Cell can only open approved papers" });
        return null;
    }
    return rows[0];` },

    // ---- results ----
    { file: "controllers/resultController.js",
      find: "const db = require(\"../config/db\");",
      done: "const { auditLog }",
      replace:
`const db = require("../config/db");
const { auditLog } = require("../services/securityService");` },
    { file: "controllers/resultController.js",
      find: "res.status(201).json({",
      done: "\"RESULT_CREATED\"",
      replace:
`await auditLog(req.user.user_id, "RESULT_CREATED", "Result", result.insertId,
            \`paper \${paper_id}, student \${student_id}, marks \${obtained_marks}, grade \${grade}\`, req.ip);
        res.status(201).json({` },

    // ---- admin ----
    { file: "controllers/adminController.js",
      find: "const db = require(\"../config/db\");",
      done: "const { passwordProblem }",
      replace:
`const db = require("../config/db");
const { auditLog } = require("../services/securityService");
const { passwordProblem } = require("../utils/validators");` },
    { file: "controllers/adminController.js",
      find: "if (password.length < 6) {",
      done: "if (passwordProblem(password)) {",
      replace: "if (passwordProblem(password)) {" },
    { file: "controllers/adminController.js",
      find: "message: \"Password must be at least 6 characters\"",
      done: "message: passwordProblem(password)",
      replace: "message: passwordProblem(password)" },
    { file: "controllers/adminController.js",
      find: "if (!new_password || new_password.length < 6) {",
      done: "passwordProblem(new_password)) {",
      replace: "if (!new_password || passwordProblem(new_password)) {" },
    { file: "controllers/adminController.js",
      find: "message: \"New password must be at least 6 characters\"",
      done: "|| \"New password is required\"",
      replace: "message: passwordProblem(new_password) || \"New password is required\"" },
    { file: "controllers/adminController.js",
      find: "res.status(201).json({",
      done: "\"USER_CREATED\"",
      replace:
`await auditLog(getMyId(req), "USER_CREATED", "User", result.insertId,
            \`role_id=\${role_id}\`, req.ip);
        res.status(201).json({` },
    { file: "controllers/adminController.js",
      find: "res.json({ message: \"User updated successfully\" });",
      done: "\"USER_UPDATED\"",
      replace:
`await auditLog(getMyId(req), "USER_UPDATED", "User", id,
            "fields: " + Object.keys(req.body || {}).join(","), req.ip);
        res.json({ message: "User updated successfully" });` },
    { file: "controllers/adminController.js",
      find: "res.json({ message: \"User is now \" + status });",
      done: "\"USER_STATUS_CHANGED\"",
      replace:
`await auditLog(getMyId(req), "USER_STATUS_CHANGED", "User", id, "now " + status, req.ip);
        res.json({ message: "User is now " + status });` },
    { file: "controllers/adminController.js",
      find: "res.json({ message: \"Password reset successfully\" });",
      done: "\"USER_PASSWORD_RESET\"",
      replace:
`await auditLog(getMyId(req), "USER_PASSWORD_RESET", "User", Number(req.params.id),
            "Password reset by admin", req.ip);
        res.json({ message: "Password reset successfully" });` },

    // ---- exam schedule + fees ----
    { file: "controllers/examController.js",
      find: "if (start_time >= end_time) {",
      done: "Use date YYYY-MM-DD",
      replace:
`const dateOk = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(exam_date)) && !isNaN(Date.parse(exam_date));
        const timeOk = (t) => /^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\\d)?$/.test(String(t));
        if (!dateOk || !timeOk(start_time) || !timeOk(end_time)) {
            return res.status(400).json({
                message: "Use date YYYY-MM-DD and time HH:MM (24 hour)"
            });
        }
        if (start_time >= end_time) {` },
    { file: "controllers/examController.js",
      find: "const db = require(\"../config/db\");",
      done: "const { auditLog }",
      replace:
`const db = require("../config/db");
const { auditLog } = require("../services/securityService");` },
    { file: "controllers/examController.js",
      find: "res.status(201).json({",
      done: "\"EXAM_SCHEDULED\"",
      replace:
`await auditLog(created_by, "EXAM_SCHEDULED", "Schedule", result.insertId,
            \`paper \${paper_id} on \${exam_date} \${start_time}-\${end_time}\`, req.ip);
        res.status(201).json({` },
    { file: "controllers/examCellController.js",
      find: "const db = require(\"../config/db\");",
      done: "const { auditLog }",
      replace:
`const db = require("../config/db");
const { auditLog } = require("../services/securityService");` },
    { file: "controllers/examCellController.js",
      find: "// Update the existing row, or create one",
      done: "\"FEE_STATUS_SET\"",
      replace:
`await auditLog(req.user.user_id, "FEE_STATUS_SET", "Student", Number(student_id),
            \`semester \${semester_id} -> \${status}\`, req.ip);
        // Update the existing row, or create one` },

    // ---- closing an exam twice at the same moment ----
    { file: "controllers/invigilatorController.js",
      find: "console.error(\"Close exam error:\", error.message);",
      done: "already being closed",
      replace:
`if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This exam is already being closed. Please check the report."
            });
        }
        console.error("Close exam error:", error.message);` },
];

// ---------------------------------------------------------------
// One bigger edit: the audit log writer (a function, replaced whole).
// The old one could fork the hash chain if two logs were written together.
// ---------------------------------------------------------------
const NEW_AUDIT =
`// ---------- audit log (audit_logs, hash-chained) ----------
// [hardening] audit writer: runs in a transaction and locks the last row, so two
// log entries written at the same moment can never share the same previous hash.
async function auditLog(userId, action, entityType, entityId, details, ip) {
    let conn;
    try {
        conn = await db.getConnection();
        await conn.beginTransaction();
        const [last] = await conn.query(
            "SELECT log_hash FROM audit_logs WHERE log_hash IS NOT NULL ORDER BY log_id DESC LIMIT 1 FOR UPDATE");
        const prev = last.length ? last[0].log_hash : GENESIS;
        const det = String(details || "").slice(0, 500);
        const logHash = c.sha256([prev, userId, action, entityType, entityId, det].join("|"));
        await conn.query(
            \`INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address, previous_log_hash, log_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)\`,
            [userId || null, action, entityType, entityId || null, det, ip || null, prev, logHash]);
        await conn.commit();
    } catch (e) {
        if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
        console.error("Audit log error:", e.message);   // never block the main action
    } finally {
        if (conn) conn.release();
    }
}

`;
const AUDIT_START = "// ---------- audit log (audit_logs, hash-chained) ----------";
const AUDIT_END = "// ---------- used by the submit route ----------";

// ---------------------------------------------------------------
// helpers
// ---------------------------------------------------------------
const read = (rel) => {
    const raw = fs.readFileSync(path.join(root, rel), "utf8");
    const crlf = raw.includes("\r\n");
    return { text: raw.replace(/\r\n/g, "\n"), crlf };
};
const toDisk = (text, crlf) => (crlf ? text.replace(/\n/g, "\r\n") : text);

// 1) plan every change in memory first
const problems = [];
for (const need of ["middleware/pdfCheck.js", "utils/validators.js"]) {
    if (!fs.existsSync(path.join(root, need))) problems.push("Create this file first: " + need);
}
const planned = new Map();      // rel path -> { text, crlf }
const get = (rel) => {
    if (!planned.has(rel)) planned.set(rel, read(rel));
    return planned.get(rel);
};

let skipped = 0;
for (const e of edits) {
    try {
        const doc = get(e.file);
        if (doc.text.includes(e.done)) { skipped++; continue; }          // already applied
        const count = doc.text.split(e.find).length - 1;
        if (count !== 1) {
            problems.push(`${e.file}: expected 1 match, found ${count} for: ${e.find.slice(0, 60)}`);
            continue;
        }
        doc.text = doc.text.replace(e.find, () => e.replace);
    } catch (err) {
        problems.push(`${e.file}: ${err.message}`);
    }
}

try {
    const doc = get("services/securityService.js");
    if (!doc.text.includes("[hardening] audit writer")) {
        const a = doc.text.indexOf(AUDIT_START);
        const b = doc.text.indexOf(AUDIT_END);
        if (a === -1 || b === -1 || b < a) {
            problems.push("services/securityService.js: audit log section not found");
        } else {
            doc.text = doc.text.slice(0, a) + NEW_AUDIT + doc.text.slice(b);
        }
    } else {
        skipped++;
    }
} catch (err) {
    problems.push("services/securityService.js: " + err.message);
}

if (problems.length > 0) {
    console.log("\nNothing was changed, because of these problems:");
    problems.forEach((p) => console.log("  - " + p));
    console.log("\nSend this list to Claude.");
    process.exit(1);
}

// 2) back up
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const backupRoot = path.join(root, "backups", "hardening-" + stamp);
const backup = (rel) => {
    const src = path.join(root, rel);
    if (!fs.existsSync(src)) return;
    const dest = path.join(backupRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
};
planned.forEach((doc, rel) => backup(rel));

// 3) write
for (const [rel, doc] of planned) {
    fs.writeFileSync(path.join(root, rel), toDisk(doc.text, doc.crlf));
}

console.log("\nBatch 3 applied.");
console.log("  edits made     : " + (edits.length + 1 - skipped) + " (already present: " + skipped + ")");
console.log("  backup folder  : " + path.relative(root, backupRoot));
console.log("\nNext: restart the server (npm run dev).");