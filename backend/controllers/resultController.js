const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const security = require("../services/securityService");
const { auditLog } = security;
const c = require("../utils/crypto");
const rs = require("../services/resultService");
const { marksheetPdf, verifyUrl } = require("../services/pdfService");
const { recordFailure } = require("./userController");

const MARKSHEET_DIR = path.join(__dirname, "..", "uploads", "marksheets");
const ids = (v) => (Array.isArray(v) ? v : []).map(Number).filter((n) => Number.isInteger(n) && n > 0);

// =====================================================
// EXAM CELL: ENTER (or correct a Draft) RESULT
// =====================================================
const createStudentResult = async (req, res) => {
    try {
        const { student_id, paper_id, obtained_marks } = req.body || {};
        if (!student_id || !paper_id || obtained_marks === undefined || obtained_marks === null || obtained_marks === "") {
            return res.status(400).json({ message: "Student, paper and obtained marks are required" });
        }
        const marks = Number(obtained_marks);
        if (!Number.isFinite(marks)) return res.status(400).json({ message: "Obtained marks must be a number" });
        if (marks < 0) return res.status(400).json({ message: "Obtained marks cannot be negative" });
        if (Math.round(marks * 100) / 100 !== marks) {
            return res.status(400).json({ message: "Obtained marks can have at most 2 decimal places" });
        }

        const [papers] = await db.query(
            `SELECT paper_id, course_id, semester_id, course_code, total_marks, status
             FROM faculty_exam_papers WHERE paper_id = ?`, [paper_id]);
        if (papers.length === 0) return res.status(404).json({ message: "Examination paper not found" });
        const paper = papers[0];
        if (paper.status !== "Approved") {
            return res.status(400).json({ message: "Result can only be entered for an approved paper" });
        }
        if (!paper.course_id || !paper.semester_id) {
            return res.status(400).json({ message: "This paper has no course or semester, so a result cannot be recorded" });
        }
        if (marks > Number(paper.total_marks)) {
            return res.status(400).json({ message: "Obtained marks cannot exceed total marks" });
        }

        const [students] = await db.query(
            "SELECT user_id, full_name FROM users WHERE user_id = ? AND role_id = 5 AND status = 'Active'", [student_id]);
        if (students.length === 0) return res.status(404).json({ message: "Active student not found" });

        const percentage = rs.round2((marks / Number(paper.total_marks)) * 100);
        const { grade, grade_points } = await rs.gradeFor(db, percentage);
        const result_status = grade === "F" ? "Fail" : "Pass";

        // one result per student, course and semester; a Draft can be corrected
        const [ex] = await db.query(
            "SELECT result_id, status FROM student_results WHERE student_id = ? AND course_id = ? AND semester_id = ?",
            [student_id, paper.course_id, paper.semester_id]);
        let result_id, updated = false;
        if (ex.length > 0) {
            if (ex[0].status !== "Draft") {
                return res.status(409).json({ message: `A result already exists for this student and course (${ex[0].status})` });
            }
            result_id = ex[0].result_id; updated = true;
            await db.query(
                `UPDATE student_results SET paper_id = ?, marks_obtained = ?, obtained_marks = ?, total_marks = ?,
                    percentage = ?, grade = ?, grade_points = ?, result_status = ?, entered_by = ?, rejection_reason = NULL
                 WHERE result_id = ?`,
                [paper.paper_id, marks, marks, paper.total_marks, percentage, grade, grade_points, result_status, req.user.user_id, result_id]);
        } else {
            const [r] = await db.query(
                `INSERT INTO student_results (student_id, course_id, semester_id, paper_id, marks_obtained, obtained_marks,
                    total_marks, percentage, grade, grade_points, result_status, status, entered_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?)`,
                [student_id, paper.course_id, paper.semester_id, paper.paper_id, marks, marks, paper.total_marks,
                    percentage, grade, grade_points, result_status, req.user.user_id]);
            result_id = r.insertId;
        }

        await auditLog(req.user.user_id, updated ? "RESULT_UPDATED" : "RESULT_CREATED", "Result", result_id,
            `paper ${paper_id}, student ${student_id}, marks ${marks}, grade ${grade}`, req.ip);
        res.status(updated ? 200 : 201).json({
            message: updated ? "Draft result updated" : "Student result created successfully",
            result_id, student_id: Number(student_id), paper_id: Number(paper_id),
            obtained_marks: marks, total_marks: Number(paper.total_marks), percentage,
            grade, grade_points, result_status, status: "Draft",
        });
    } catch (error) {
        console.error("Create student result error:", error.message);
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Result already exists for this student and course" });
        res.status(500).json({ message: "Failed to create student result" });
    }
};

// =====================================================
// LIST RESULTS (Exam Cell, HOD of the department, admin)
// =====================================================
const listResults = async (req, res) => {
    try {
        const { semester_id, status, course_id, student_id } = req.query;
        const where = [], params = [];
        if (semester_id) { where.push("r.semester_id = ?"); params.push(Number(semester_id)); }
        if (course_id) { where.push("r.course_id = ?"); params.push(Number(course_id)); }
        if (student_id) { where.push("r.student_id = ?"); params.push(Number(student_id)); }
        if (status) {
            if (!["Draft", "Submitted", "Approved", "Published"].includes(status)) {
                return res.status(400).json({ message: "Invalid status" });
            }
            where.push("r.status = ?"); params.push(status);
        }
        if (req.user.role_id === 3) {
            where.push("u.department_id = (SELECT department_id FROM users WHERE user_id = ?)");
            params.push(req.user.user_id);
        }
        const [rows] = await db.query(
            `SELECT r.result_id, r.student_id, u.full_name AS student_name, u.registration_no,
                    r.course_id, c.course_code, c.course_name, c.credit_hours, r.semester_id, s.semester_name,
                    r.paper_id, p.exam_type, r.marks_obtained, r.total_marks, r.percentage, r.grade, r.grade_points,
                    r.status, r.rejection_reason, r.result_hash, r.blockchain_tx_id,
                    (r.blockchain_tx_id IS NOT NULL) AS ledger_anchored,
                    r.entered_by, r.approved_by, hu.full_name AS approved_by_name,
                    r.submitted_at, r.approved_at, r.published_at, r.created_at
             FROM student_results r
             JOIN users u ON u.user_id = r.student_id
             LEFT JOIN courses c ON c.course_id = r.course_id
             LEFT JOIN semesters s ON s.semester_id = r.semester_id
             LEFT JOIN faculty_exam_papers p ON p.paper_id = r.paper_id
             LEFT JOIN users hu ON hu.user_id = r.approved_by
             ${where.length ? "WHERE " + where.join(" AND ") : ""}
             ORDER BY r.updated_at DESC, r.result_id DESC LIMIT 1000`, params);
        res.json({ message: "Results retrieved successfully", results: rows });
    } catch (e) {
        console.error("List results error:", e.message);
        res.status(500).json({ message: "Failed to retrieve results" });
    }
};

// =====================================================
// EXAM CELL: SUBMIT drafts for HOD approval
// =====================================================
const submitResults = async (req, res) => {
    try {
        const list = ids(req.body && req.body.result_ids);
        if (list.length === 0) return res.status(400).json({ message: "Select at least one result" });
        const [r] = await db.query(
            `UPDATE student_results SET status = 'Submitted', submitted_at = NOW(), rejection_reason = NULL
             WHERE status = 'Draft' AND result_id IN (?) AND grade_points IS NOT NULL AND course_id IS NOT NULL`, [list]);
        await auditLog(req.user.user_id, "RESULT_SUBMITTED", "Result", list[0], `ids ${list.join(",")} (${r.affectedRows} submitted)`, req.ip);
        res.json({ message: `${r.affectedRows} result(s) submitted for HOD approval`, submitted: r.affectedRows });
    } catch (e) {
        console.error("Submit results error:", e.message);
        res.status(500).json({ message: "Failed to submit results" });
    }
};

// =====================================================
// HOD: APPROVE (password + RSA signature + ledger block)
// =====================================================
const approveResult = async (req, res) => {
    let conn;
    try {
        const resultId = Number(req.params.id);
        const { password } = req.body || {};
        const hodId = req.user.user_id;
        if (typeof password !== "string" || password.length === 0) {
            return res.status(400).json({ message: "Enter your password to sign this approval" });
        }
        const [me] = await db.query(
            `SELECT user_id, password, department_id, failed_attempts,
                    (locked_until IS NOT NULL AND locked_until > NOW()) AS is_locked FROM users WHERE user_id = ?`, [hodId]);
        if (me.length === 0 || me[0].is_locked) return res.status(403).json({ message: "Your account is locked. Try again later." });
        if (!(await bcrypt.compare(password, me[0].password))) {
            await recordFailure(me[0], req.ip);
            await auditLog(hodId, "RESULT_PASSWORD_FAILED", "Result", resultId, "Wrong password when approving a result", req.ip);
            return res.status(403).json({ message: "Password is not correct" });
        }

        conn = await db.getConnection();
        await conn.beginTransaction();
        const [rows] = await conn.query(
            `SELECT r.*, u.department_id AS student_department, u.registration_no, c.course_code
             FROM student_results r JOIN users u ON u.user_id = r.student_id
             LEFT JOIN courses c ON c.course_id = r.course_id
             WHERE r.result_id = ? FOR UPDATE`, [resultId]);
        if (rows.length === 0) { await conn.rollback(); return res.status(404).json({ message: "Result not found" }); }
        const r = rows[0];
        if (me[0].department_id === null || me[0].department_id !== r.student_department) {
            await conn.rollback(); return res.status(403).json({ message: "This result belongs to another department" });
        }
        if (r.status !== "Submitted") { await conn.rollback(); return res.status(409).json({ message: `Only submitted results can be approved (this one is ${r.status})` }); }

        const hash = rs.resultHash(r);
        const key = await security.getSigningKey(conn, hodId);
        const fp = security.keyFingerprint(key);
        const signature = c.signHash(rs.resultMessage(hash, r.result_id), key);
        const txId = await security.recordOnLedger(conn, r.result_id, hash, hodId, "Result", fp, "Approved");
        await conn.query(
            `UPDATE student_results SET status = 'Approved', approved_by = ?, approval_signature = ?, result_hash = ?,
                    signer_key_fp = ?, blockchain_tx_id = ?, approved_at = NOW(), rejection_reason = NULL
             WHERE result_id = ?`, [hodId, signature, hash, fp, txId, r.result_id]);
        await conn.commit();
        await security.saveAnchor();
        await auditLog(hodId, "RESULT_APPROVED", "Result", r.result_id, `hash ${hash.slice(0, 16)}, ledger tx ${txId}`, req.ip);
        res.json({ message: "Result approved, signed and recorded on the ledger", result_id: r.result_id, status: "Approved", result_hash: hash, blockchain_tx_id: txId });
    } catch (e) {
        if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
        console.error("Approve result error:", e.message);
        res.status(500).json({ message: "Failed to approve result" });
    } finally {
        if (conn) conn.release();
    }
};

// =====================================================
// HOD: REJECT with a reason (goes back to Draft)
// =====================================================
const rejectResult = async (req, res) => {
    try {
        const resultId = Number(req.params.id);
        const reason = String((req.body && req.body.reason) || "").trim();
        if (reason.length < 5) return res.status(400).json({ message: "A rejection needs a reason (at least 5 characters)" });
        const [rows] = await db.query(
            `SELECT r.result_id, r.status, u.department_id AS student_department,
                    (SELECT department_id FROM users WHERE user_id = ?) AS hod_department
             FROM student_results r JOIN users u ON u.user_id = r.student_id WHERE r.result_id = ?`, [req.user.user_id, resultId]);
        if (rows.length === 0) return res.status(404).json({ message: "Result not found" });
        const r = rows[0];
        if (r.hod_department === null || r.hod_department !== r.student_department) {
            return res.status(403).json({ message: "This result belongs to another department" });
        }
        if (r.status !== "Submitted") return res.status(409).json({ message: `Only submitted results can be rejected (this one is ${r.status})` });
        await db.query(
            "UPDATE student_results SET status = 'Draft', rejection_reason = ?, submitted_at = NULL WHERE result_id = ? AND status = 'Submitted'",
            [reason.slice(0, 255), resultId]);
        await auditLog(req.user.user_id, "RESULT_REJECTED", "Result", resultId, reason.slice(0, 200), req.ip);
        res.json({ message: "Result sent back to the Exam Cell", result_id: resultId, status: "Draft" });
    } catch (e) {
        console.error("Reject result error:", e.message);
        res.status(500).json({ message: "Failed to reject result" });
    }
};

// =====================================================
// EXAM CELL: PUBLISH approved results, then GPA / CGPA
// =====================================================
const publishResults = async (req, res) => {
    let conn;
    try {
        const list = ids(req.body && req.body.result_ids);
        if (list.length === 0) return res.status(400).json({ message: "Select at least one result" });
        conn = await db.getConnection();
        await conn.beginTransaction();
        const [rows] = await conn.query(
            `SELECT r.*, u.registration_no, c.course_code FROM student_results r
             JOIN users u ON u.user_id = r.student_id LEFT JOIN courses c ON c.course_id = r.course_id
             WHERE r.result_id IN (?) AND r.status = 'Approved' FOR UPDATE`, [list]);
        const bad = [], good = [];
        for (const r of rows) {
            // the approved fingerprint must still match the stored fields
            (r.result_hash && rs.resultHash(r) === r.result_hash && r.blockchain_tx_id ? good : bad).push(r);
        }
        if (bad.length > 0) {
            await conn.rollback();
            await auditLog(req.user.user_id, "RESULT_PUBLISH_BLOCKED", "Result", bad[0].result_id,
                "Stored result no longer matches its approved hash", req.ip);
            return res.status(409).json({ message: `Result #${bad[0].result_id} no longer matches its approved fingerprint. Publishing stopped.` });
        }
        if (good.length > 0) {
            await conn.query(
                "UPDATE student_results SET status = 'Published', published_at = NOW(), published_by = ? WHERE result_id IN (?)",
                [req.user.user_id, good.map((r) => r.result_id)]);
            for (const sid of new Set(good.map((r) => r.student_id))) await rs.recomputeGpa(conn, sid);
        }
        await conn.commit();
        await auditLog(req.user.user_id, "RESULT_PUBLISHED", "Result", good.length ? good[0].result_id : null,
            `ids ${good.map((r) => r.result_id).join(",")}; GPA recalculated`, req.ip);
        res.json({ message: `${good.length} result(s) published`, published: good.length, skipped: list.length - good.length });
    } catch (e) {
        if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
        console.error("Publish results error:", e.message);
        res.status(500).json({ message: "Failed to publish results" });
    } finally {
        if (conn) conn.release();
    }
};

// =====================================================
// STUDENT: VIEW OWN (published) RESULTS + GPA
// =====================================================
const getMyResults = async (req, res) => {
    try {
        const student_id = req.user.user_id;
        const [results] = await db.query(
            `SELECT r.result_id, r.student_id, r.paper_id, r.course_id, c.course_code, c.course_name, c.credit_hours,
                    r.semester_id, s.semester_name, p.exam_type, r.total_marks, r.marks_obtained AS obtained_marks,
                    r.percentage, r.grade, r.grade_points, r.result_status, r.status, r.result_hash,
                    (r.blockchain_tx_id IS NOT NULL) AS ledger_anchored, b.block_number, r.published_at, r.created_at
             FROM student_results r
             LEFT JOIN courses c ON c.course_id = r.course_id
             LEFT JOIN semesters s ON s.semester_id = r.semester_id
             LEFT JOIN faculty_exam_papers p ON p.paper_id = r.paper_id
             LEFT JOIN blockchain_transactions b ON b.tx_id = r.blockchain_tx_id
             WHERE r.student_id = ? AND r.status = 'Published'
             ORDER BY s.start_date DESC, c.course_code`, [student_id]);
        const [gpa] = await db.query(
            `SELECT g.semester_id, s.semester_name, g.semester_credit_hours, g.gpa, g.cgpa
             FROM student_gpa g JOIN semesters s ON s.semester_id = g.semester_id
             WHERE g.student_id = ? ORDER BY s.start_date DESC`, [student_id]);
        res.json({
            message: "Your results retrieved successfully", results, gpa,
            cgpa: gpa.length ? Number(gpa[0].cgpa) : null,
        });
    } catch (error) {
        console.error("Get my results error:", error.message);
        res.status(500).json({ message: "Failed to retrieve your results" });
    }
};

// =====================================================
// MARKSHEETS
// =====================================================
async function ledgerSigner(conn, userId) {
    const key = await security.getSigningKey(conn, userId);
    return security.keyFingerprint(key);
}

// builds, stores, hashes and anchors one marksheet. Returns the marksheet row info.
async function issueMarksheet(studentId, semesterId, issuerId, regenerate) {
    const [st] = await db.query(
        `SELECT u.user_id, u.full_name, u.registration_no, pr.program_name
         FROM users u LEFT JOIN programs pr ON pr.program_id = u.program_id WHERE u.user_id = ? AND u.role_id = 5`, [studentId]);
    const [sem] = await db.query("SELECT semester_id, semester_name FROM semesters WHERE semester_id = ?", [semesterId]);
    if (!st.length || !sem.length) return { error: "Student or semester not found", code: 404 };
    const [results] = await db.query(
        `SELECT r.*, c.course_code, c.course_name, c.credit_hours FROM student_results r
         JOIN courses c ON c.course_id = r.course_id
         WHERE r.student_id = ? AND r.semester_id = ? AND r.status = 'Published' ORDER BY c.course_code`, [studentId, semesterId]);
    if (results.length === 0) return { error: "No published results for this student in this semester", code: 400 };
    const [existing] = await db.query("SELECT * FROM marksheets WHERE student_id = ? AND semester_id = ?", [studentId, semesterId]);
    if (existing.length > 0 && !regenerate) return { existing: existing[0] };

    const [g] = await db.query("SELECT gpa, cgpa, semester_credit_hours FROM student_gpa WHERE student_id = ? AND semester_id = ?", [studentId, semesterId]);
    let gpa = g[0];
    if (!gpa) { await rs.recomputeGpa(db, studentId); [[gpa]] = await db.query("SELECT gpa, cgpa, semester_credit_hours FROM student_gpa WHERE student_id = ? AND semester_id = ?", [studentId, semesterId]); }

    const code = existing.length ? existing[0].verification_code : "MS-" + crypto.randomBytes(8).toString("hex").toUpperCase();
    const issuedAt = new Date();
    const buf = await marksheetPdf({
        student: st[0], semester: sem[0], program: st[0].program_name, results,
        gpa: gpa.gpa, cgpa: gpa.cgpa, credit_hours: gpa.semester_credit_hours, code, issued_at: issuedAt,
    });
    const hash = c.sha256(buf);
    fs.mkdirSync(MARKSHEET_DIR, { recursive: true });
    const file = path.join(MARKSHEET_DIR, `${code}-${Date.now()}.pdf`);
    fs.writeFileSync(file, buf);

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        let id;
        if (existing.length) {
            id = existing[0].marksheet_id;
            await conn.query("UPDATE marksheets SET document_hash = ?, file_path = ?, issued_by = ?, issued_at = NOW() WHERE marksheet_id = ?", [hash, file, issuerId, id]);
        } else {
            const [ins] = await conn.query(
                "INSERT INTO marksheets (student_id, semester_id, verification_code, file_path, document_hash, issued_by) VALUES (?, ?, ?, ?, ?, ?)",
                [studentId, semesterId, code, file, hash, issuerId]);
            id = ins.insertId;
        }
        const fp = await ledgerSigner(conn, issuerId);
        const txId = await security.recordOnLedger(conn, id, hash, issuerId, "Marksheet", fp, "Issued");
        await conn.query("UPDATE marksheets SET blockchain_tx_id = ? WHERE marksheet_id = ?", [txId, id]);
        await conn.commit();
        await security.saveAnchor();
        await auditLog(issuerId, existing.length ? "MARKSHEET_REGENERATED" : "MARKSHEET_ISSUED", "Marksheet", id,
            `student ${studentId}, semester ${semesterId}, hash ${hash.slice(0, 16)}, ledger tx ${txId}`, null);
        return { marksheet_id: id, verification_code: code, document_hash: hash, blockchain_tx_id: txId, student_id: studentId, semester_id: semesterId, regenerated: existing.length > 0 };
    } catch (e) {
        await conn.rollback();
        try { fs.unlinkSync(file); } catch (_) { /* ignore */ }
        throw e;
    } finally {
        conn.release();
    }
}

// POST /api/results/marksheets/generate { student_id?, semester_id, regenerate? }
const generateMarksheets = async (req, res) => {
    try {
        const { student_id, semester_id, regenerate } = req.body || {};
        if (!semester_id) return res.status(400).json({ message: "Semester is required" });
        let students;
        if (student_id) students = [Number(student_id)];
        else {
            const [rows] = await db.query(
                `SELECT DISTINCT student_id FROM student_results WHERE semester_id = ? AND status = 'Published'`, [semester_id]);
            students = rows.map((r) => r.student_id);
        }
        if (students.length === 0) return res.status(400).json({ message: "No published results in this semester yet" });
        const issued = [], skipped = [];
        for (const sid of students) {
            const out = await issueMarksheet(sid, Number(semester_id), req.user.user_id, !!regenerate);
            if (out.error) {
                if (student_id) return res.status(out.code).json({ message: out.error });
                skipped.push({ student_id: sid, reason: out.error });
            } else if (out.existing) skipped.push({ student_id: sid, reason: "Marksheet already issued", marksheet_id: out.existing.marksheet_id });
            else issued.push(out);
        }
        res.status(issued.length ? 201 : 200).json({
            message: `${issued.length} marksheet(s) generated${skipped.length ? `, ${skipped.length} skipped` : ""}`, issued, skipped,
        });
    } catch (e) {
        console.error("Generate marksheets error:", e.message);
        res.status(500).json({ message: "Failed to generate marksheets" });
    }
};

// GET /api/results/marksheets?semester_id=  (Exam Cell / admin): who has published results, who has a marksheet
const listMarksheetStatus = async (req, res) => {
    try {
        const { semester_id } = req.query;
        if (!semester_id) return res.status(400).json({ message: "Semester is required" });
        const [rows] = await db.query(
            `SELECT u.user_id AS student_id, u.full_name, u.registration_no,
                    SUM(r.status = 'Published') AS published, COUNT(*) AS total,
                    g.gpa, g.cgpa, m.marksheet_id, m.verification_code, m.issued_at
             FROM student_results r JOIN users u ON u.user_id = r.student_id
             LEFT JOIN student_gpa g ON g.student_id = r.student_id AND g.semester_id = r.semester_id
             LEFT JOIN marksheets m ON m.student_id = r.student_id AND m.semester_id = r.semester_id
             WHERE r.semester_id = ? GROUP BY u.user_id, u.full_name, u.registration_no, g.gpa, g.cgpa, m.marksheet_id, m.verification_code, m.issued_at
             HAVING published > 0 ORDER BY u.full_name`, [semester_id]);
        res.json({ students: rows.map((r) => ({ ...r, published: Number(r.published), total: Number(r.total) })) });
    } catch (e) {
        console.error("Marksheet status error:", e.message);
        res.status(500).json({ message: "Failed to load marksheets" });
    }
};

const getMyMarksheets = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT m.marksheet_id, m.semester_id, s.semester_name, m.verification_code, m.document_hash,
                    m.issued_at, (m.blockchain_tx_id IS NOT NULL) AS ledger_anchored, g.gpa, g.cgpa
             FROM marksheets m JOIN semesters s ON s.semester_id = m.semester_id
             LEFT JOIN student_gpa g ON g.student_id = m.student_id AND g.semester_id = m.semester_id
             WHERE m.student_id = ? ORDER BY s.start_date DESC`, [req.user.user_id]);
        res.json({ marksheets: rows.map((r) => ({ ...r, verify_url: verifyUrl(r.verification_code) })) });
    } catch (e) {
        console.error("My marksheets error:", e.message);
        res.status(500).json({ message: "Failed to load your marksheets" });
    }
};

// GET /api/results/marksheets/:id/pdf  (owner student, Exam Cell, admin)
const downloadMarksheet = async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM marksheets WHERE marksheet_id = ?", [Number(req.params.id)]);
        if (rows.length === 0) return res.status(404).json({ message: "Marksheet not found" });
        const m = rows[0];
        if (req.user.role_id === 5 && m.student_id !== req.user.user_id) return res.status(403).json({ message: "This marksheet belongs to another student" });
        if (!m.file_path || !fs.existsSync(m.file_path)) return res.status(404).json({ message: "The marksheet file is missing" });
        const buf = fs.readFileSync(m.file_path);
        if (c.sha256(buf) !== m.document_hash) {
            await auditLog(req.user.user_id, "MARKSHEET_FILE_TAMPERED", "Marksheet", m.marksheet_id, "Stored file does not match its recorded hash", req.ip);
            return res.status(409).json({ message: "The stored marksheet file no longer matches its recorded fingerprint" });
        }
        await auditLog(req.user.user_id, "MARKSHEET_DOWNLOADED", "Marksheet", m.marksheet_id, "", req.ip);
        res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="marksheet-${m.verification_code}.pdf"` });
        res.send(buf);
    } catch (e) {
        console.error("Download marksheet error:", e.message);
        res.status(500).json({ message: "Failed to download marksheet" });
    }
};

module.exports = {
    createStudentResult, listResults, submitResults, approveResult, rejectResult, publishResults,
    getMyResults, generateMarksheets, listMarksheetStatus, getMyMarksheets, downloadMarksheet,
};
