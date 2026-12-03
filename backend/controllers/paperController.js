const db = require("../config/db");
const fs = require("fs");
const { validateSubmission, saveQuestions, notify } = require("../services/paperValidationService");
const security = require("../services/securityService");
const bcrypt = require("bcrypt");
const { recordFailure } = require("./userController");

// =====================================================
// FACULTY: SUBMIT EXAMINATION PAPER WITH PDF
// =====================================================

const submitPaper = async (req, res) => {
    try {

        const {
            course_id,
            course_code,
            course_name,
            semester_id,
            semester,
            exam_type,
            total_marks
        } = req.body || {};

        // -------------------------------------------------
        // Get logged-in Faculty ID from JWT
        // -------------------------------------------------

        const faculty_id = req.user.user_id;

        // -------------------------------------------------
        // Basic required field validation
        // -------------------------------------------------

        if (
            !course_code ||
            !course_name ||
            !exam_type ||
            total_marks === undefined ||
            total_marks === null
        ) {
            return res.status(400).json({
                message: "All paper details are required"
            });
        }

        // -------------------------------------------------
        // Validate Course ID
        // -------------------------------------------------

        let final_course_id = course_id;

        // If course_id was not sent, find it using course_code
        if (!final_course_id) {
            const [courses] = await db.query(
                `SELECT course_id
                 FROM courses
                 WHERE course_code = ?`,
                [course_code]
            );

            if (courses.length === 0) {
                return res.status(404).json({
                    message: "Course not found"
                });
            }

            final_course_id = courses[0].course_id;
        }

        // -------------------------------------------------
        // Validate Semester ID
        // -------------------------------------------------

        let final_semester_id = semester_id;

        // If semester_id was not sent but semester contains ID
        if (!final_semester_id && semester) {
            if (!isNaN(Number(semester))) {
                final_semester_id = Number(semester);
            } else {
                // If semester name was sent, find its ID
                const [semesters] = await db.query(
                    `SELECT semester_id
                     FROM semesters
                     WHERE semester_name = ?`,
                    [semester]
                );

                if (semesters.length === 0) {
                    return res.status(404).json({
                        message: "Semester not found"
                    });
                }

                final_semester_id = semesters[0].semester_id;
            }
        }

        if (!final_semester_id) {
            return res.status(400).json({
                message: "Semester is required"
            });
        }

        // -------------------------------------------------
        // Validate Exam Type
        // -------------------------------------------------

        const allowedExamTypes = [
            "Mid",
            "Final",
            "Quiz",
            "Assignment"
        ];

        if (!allowedExamTypes.includes(exam_type)) {
            return res.status(400).json({
                message: "Invalid examination type"
            });
        }

        // -------------------------------------------------
        // IMPORTANT:
        // MID = 25 MARKS
        // FINAL = 50 MARKS
        // -------------------------------------------------

        if (
            exam_type === "Mid" &&
            Number(total_marks) !== 25
        ) {
            return res.status(400).json({
                message: "Mid examination must have total marks of 25"
            });
        }

        if (
            exam_type === "Final" &&
            Number(total_marks) !== 50
        ) {
            return res.status(400).json({
                message: "Final examination must have total marks of 50"
            });
        }

        // -------------------------------------------------
        // Validate total marks
        // -------------------------------------------------

        if (Number(total_marks) <= 0) {
            return res.status(400).json({
                message: "Total marks must be greater than 0"
            });
        }

        // -------------------------------------------------
        // Check PDF file
        // -------------------------------------------------

        if (!req.file) {
            return res.status(400).json({
                message: "Examination paper PDF is required"
            });
        }

        // -------------------------------------------------
        // Save uploaded PDF path
        // -------------------------------------------------

        // [batch4] course must be assigned to this faculty member for this semester
        const [assigned] = await db.query(
            "SELECT assignment_id FROM course_assignments WHERE course_id = ? AND faculty_id = ? AND semester_id = ? LIMIT 1",
            [final_course_id, faculty_id, final_semester_id]
        );
        if (assigned.length === 0) {
            return res.status(403).json({
                message: "This course is not assigned to you for this semester"
            });
        }

        // [batch4] the same paper cannot be submitted twice while it is Pending or Approved
        const [duplicate] = await db.query(
            `SELECT paper_id FROM faculty_exam_papers
             WHERE faculty_id = ? AND course_id = ? AND semester_id = ? AND exam_type = ?
             AND status IN ('Pending', 'Approved') LIMIT 1`,
            [faculty_id, final_course_id, final_semester_id, exam_type]
        );
        if (duplicate.length > 0) {
            return res.status(409).json({
                message: "A paper for this course, semester and exam type is already submitted (paper " +
                    duplicate[0].paper_id + ")"
            });
        }

        const check = await validateSubmission(req, final_course_id, course_code, total_marks);
        if (!check.ok) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({
                message: "Paper failed automatic CLO/PLO validation",
                errors: check.errors
            });
        }

        const file_path = req.file.path;
        const sec = await security.prepareSubmission(faculty_id, file_path);

        // -------------------------------------------------
        // Insert paper into database
        // -------------------------------------------------

        const [result] = await db.query(
            `INSERT INTO faculty_exam_papers
            (
                faculty_id,
                course_id,
                semester_id,
                course_code,
                course_name,
                exam_type,
                total_marks,
                file_path,
                paper_hash,
                faculty_signature,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
            [
                faculty_id,
                final_course_id,
                final_semester_id,
                course_code,
                course_name,
                exam_type,
                Number(total_marks),
                file_path,
                sec.paper_hash,
                sec.faculty_signature
            ]
        );

        try {
            await saveQuestions(result.insertId, check.questions, check.clos);
        } catch (questionErr) {
            // [hardening] do not leave a half-saved paper behind
            await security.removePaper(result.insertId);
            throw questionErr;
        }

        try {
            await security.recordSubmission(result.insertId, faculty_id, sec.paper_hash);
        } catch (secErr) {
            await security.removePaper(result.insertId);
            throw secErr;
        }

        // -------------------------------------------------
        // Success response
        // -------------------------------------------------

        res.status(201).json({
            message: "Examination paper submitted successfully",
            paper_id: result.insertId,
            course_id: Number(final_course_id),
            semester_id: Number(final_semester_id),
            course_code: course_code,
            course_name: course_name,
            exam_type: exam_type,
            total_marks: Number(total_marks),
            status: "Pending"
        });

    } catch (error) {

        console.error(
            "Paper submission error:",
            error.message
        );

        // -------------------------------------------------
        // Delete uploaded file if database insertion fails
        // -------------------------------------------------

        if (
            req.file &&
            fs.existsSync(req.file.path)
        ) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            message: "Failed to submit examination paper"
        });
    }
};


// =====================================================
// FACULTY: VIEW OWN SUBMITTED PAPERS
// =====================================================

const getMyPapers = async (req, res) => {
    try {

        const faculty_id = req.user.user_id;

        const [papers] = await db.query(
            `SELECT
                paper_id,
                course_id,
                semester_id,
                course_code,
                course_name,
                exam_type,
                total_marks,
                status,
                submitted_at,
                (SELECT h.review_comment FROM paper_review_history h
                  WHERE h.paper_id = faculty_exam_papers.paper_id
                  ORDER BY h.review_id DESC LIMIT 1) AS review_comment,
                (SELECT h.reviewed_at FROM paper_review_history h
                  WHERE h.paper_id = faculty_exam_papers.paper_id
                  ORDER BY h.review_id DESC LIMIT 1) AS reviewed_at
             FROM faculty_exam_papers
             WHERE faculty_id = ?
             ORDER BY submitted_at DESC`,
            [faculty_id]
        );

        res.status(200).json({
            message:
                "Your examination papers retrieved successfully",
            papers: papers
        });

    } catch (error) {

        console.error(
            "Get my papers error:",
            error.message
        );

        res.status(500).json({
            message:
                "Failed to retrieve your examination papers"
        });
    }
};


// =====================================================
// HOD: VIEW ALL PENDING EXAMINATION PAPERS
// =====================================================

const getPendingPapers = async (req, res) => {
    try {

        const [papers] = await db.query(
            `SELECT
                paper_id,
                faculty_id,
                course_id,
                semester_id,
                course_code,
                course_name,
                exam_type,
                total_marks,
                status,
                submitted_at
             FROM faculty_exam_papers
             WHERE status = 'Pending'
             AND faculty_id IN (SELECT user_id FROM users WHERE department_id =
                     (SELECT department_id FROM users WHERE user_id = ?))
             ORDER BY submitted_at DESC`,
            [req.user.user_id]
        );

        res.status(200).json({
            message:
                "Pending examination papers retrieved successfully",
            papers: papers
        });

    } catch (error) {

        console.error(
            "Get pending papers error:",
            error.message
        );

        res.status(500).json({
            message:
                "Failed to retrieve pending examination papers"
        });
    }
};


// =====================================================
// EXAM CELL: VIEW APPROVED EXAMINATION PAPERS
// =====================================================

const getApprovedPapers = async (req, res) => {
    try {

        const [papers] = await db.query(
            `SELECT
                paper_id,
                faculty_id,
                course_id,
                semester_id,
                course_code,
                course_name,
                exam_type,
                total_marks,
                status,
                submitted_at
             FROM faculty_exam_papers
             WHERE status = 'Approved'
             ORDER BY submitted_at DESC`
        );

        res.status(200).json({
            message:
                "Approved examination papers retrieved successfully",
            papers: papers
        });

    } catch (error) {

        console.error(
            "Get approved papers error:",
            error.message
        );

        res.status(500).json({
            message:
                "Failed to retrieve approved examination papers"
        });
    }
};


// =====================================================
// HOD: APPROVE OR REJECT EXAMINATION PAPER
// + SAVE REVIEW HISTORY
// =====================================================

const reviewPaper = async (req, res) => {

    let connection;

    try {

        const { paper_id } = req.params;

        const {
            status,
            review_comment,
            password
        } = req.body || {};

        // -------------------------------------------------
        // Get HOD ID from JWT
        // -------------------------------------------------

        const reviewer_id = req.user.user_id;

        // -------------------------------------------------
        // Validate decision
        // -------------------------------------------------

        if (
            !["Approved", "Rejected"].includes(status)
        ) {
            return res.status(400).json({
                message:
                    "Status must be Approved or Rejected"
            });
        }

        // -------------------------------------------------
        // Get database connection
        // -------------------------------------------------

        // [batch4] a rejection needs a reason
        if (status === "Rejected" &&
            !(typeof review_comment === "string" && review_comment.trim().length >= 5)) {
            return res.status(400).json({
                message: "A rejection needs a reason (at least 5 characters)"
            });
        }

        // [batch4] a HOD can only review papers of their own department
        const [scope] = await db.query(
            `SELECT h.department_id AS hod_department, f.department_id AS faculty_department
             FROM faculty_exam_papers p
             JOIN users f ON f.user_id = p.faculty_id
             JOIN users h ON h.user_id = ?
             WHERE p.paper_id = ?`,
            [reviewer_id, paper_id]
        );
        if (scope.length > 0 &&
            (scope[0].hod_department === null ||
             scope[0].hod_department !== scope[0].faculty_department)) {
            return res.status(403).json({
                message: "This paper belongs to another department"
            });
        }

        // The HOD confirms the decision with their password, so a stolen login token is not enough
        if (typeof password !== "string" || password.length === 0) {
            return res.status(400).json({ message: "Enter your password to confirm the decision" });
        }
        const [me] = await db.query(
            `SELECT user_id, password, failed_attempts,
                    (locked_until IS NOT NULL AND locked_until > NOW()) AS is_locked
             FROM users WHERE user_id = ?`,
            [reviewer_id]
        );
        if (me.length === 0 || me[0].is_locked) {
            return res.status(403).json({ message: "Your account is locked. Try again later." });
        }
        if (!(await bcrypt.compare(password, me[0].password))) {
            await recordFailure(me[0], req.ip);
            await security.auditLog(reviewer_id, "REVIEW_PASSWORD_FAILED", "Paper", Number(paper_id),
                "Wrong password when confirming a decision", req.ip);
            return res.status(403).json({ message: "Password is not correct" });
        }

        connection = await db.getConnection();

        // -------------------------------------------------
        // Start transaction
        // -------------------------------------------------

        await connection.beginTransaction();

        // -------------------------------------------------
        // Check paper exists and is Pending
        // -------------------------------------------------

        const [papers] = await connection.query(
            `SELECT
                paper_id,
                faculty_id,
                file_path,
                paper_hash,
                faculty_signature,
                exam_type,
                total_marks
             FROM faculty_exam_papers
             WHERE paper_id = ?
             AND status = 'Pending'
             FOR UPDATE`,
            [paper_id]
        );

        if (papers.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                message:
                    "Pending examination paper not found"
            });
        }

        const paper = papers[0];

        const secCheck = await security.checkBeforeReview(connection, paper, status);
        if (!secCheck.ok) {
            await connection.rollback();
            return res.status(409).json({ message: secCheck.message });
        }

        // -------------------------------------------------
        // Final safety validation:
        // Mid = 25
        // Final = 50
        // -------------------------------------------------

        if (
            paper.exam_type === "Mid" &&
            Number(paper.total_marks) !== 25
        ) {

            await connection.rollback();

            return res.status(400).json({
                message:
                    "Invalid Mid examination total marks. It must be 25."
            });
        }

        if (
            paper.exam_type === "Final" &&
            Number(paper.total_marks) !== 50
        ) {

            await connection.rollback();

            return res.status(400).json({
                message:
                    "Invalid Final examination total marks. It must be 50."
            });
        }

        // -------------------------------------------------
        // Update paper status
        // -------------------------------------------------

        await connection.query(
            `UPDATE faculty_exam_papers
             SET status = ?
             WHERE paper_id = ?`,
            [
                status,
                paper_id
            ]
        );

        // -------------------------------------------------
        // Save review history
        // -------------------------------------------------

        await connection.query(
            `INSERT INTO paper_review_history
            (
                paper_id,
                reviewer_id,
                decision,
                review_comment
            )
            VALUES (?, ?, ?, ?)`,
            [
                paper_id,
                reviewer_id,
                status,
                review_comment || null
            ]
        );

        await security.recordReview(connection, paper, status, reviewer_id);

        // -------------------------------------------------
        // Complete transaction
        // -------------------------------------------------

        await connection.commit();
        await security.saveAnchor();
        await security.auditLog(reviewer_id, "PAPER_" + status.toUpperCase(), "Paper",
            Number(paper_id), review_comment ? String(review_comment).slice(0, 200) : "no comment", req.ip);

        // Tell the faculty member the decision (a failure here never undoes the review)
        try {
            await notify(
                paper.faculty_id,
                "Paper " + status.toLowerCase() + " (" + paper.exam_type + ", paper #" + paper_id + ")",
                review_comment
                    ? "HOD comment: " + String(review_comment).slice(0, 300)
                    : "Your paper was " + status.toLowerCase() + " by the HOD."
            );
        } catch (notifyError) {
            console.error("Notification error:", notifyError.message);
        }

        res.status(200).json({
            message:
                `Examination paper ${status.toLowerCase()} successfully`,
            paper_id: Number(paper_id),
            status: status,
            reviewed_by: reviewer_id
        });

    } catch (error) {

        // -------------------------------------------------
        // Rollback transaction
        // -------------------------------------------------

        if (connection) {
            await connection.rollback();
        }

        console.error(
            "Paper review error:",
            error.message
        );

        res.status(500).json({
            message:
                "Failed to review examination paper"
        });

    } finally {

        // -------------------------------------------------
        // Release connection
        // -------------------------------------------------

        if (connection) {
            connection.release();
        }
    }
};


// =====================================================
// EXPORT ALL PAPER CONTROLLERS
// =====================================================

// =====================================================
// HOD: PAPERS THIS HOD HAS ALREADY REVIEWED (approval history)
// =====================================================
const getReviewHistory = async (req, res) => {
    try {
        const [papers] = await db.query(
            `SELECT p.paper_id, p.course_code, p.course_name, p.exam_type, p.total_marks, p.status,
                    p.paper_hash, p.submitted_at, f.full_name AS faculty_name,
                    r.decision, r.review_comment, r.reviewed_at
             FROM paper_review_history r
             JOIN faculty_exam_papers p ON p.paper_id = r.paper_id
             JOIN users f ON f.user_id = p.faculty_id
             WHERE r.reviewer_id = ?
             ORDER BY r.reviewed_at DESC`, [req.user.user_id]);
        res.json({ message: "Review history retrieved successfully", papers });
    } catch (error) {
        console.error("Review history error:", error.message);
        res.status(500).json({ message: "Failed to retrieve review history" });
    }
};

// =====================================================
// ONE PAPER WITH QUESTIONS, CLO MAPPING AND REVIEW HISTORY
// Faculty (own papers), HOD (own department), Exam Cell, Admin
// =====================================================
const getPaperDetail = async (req, res) => {
    try {
        const id = Number(req.params.paper_id);
        if (!Number.isInteger(id)) return res.status(400).json({ message: "Invalid paper id" });

        const [rows] = await db.query(
            `SELECT p.paper_id, p.faculty_id, p.course_id, p.semester_id, p.course_code, p.course_name, p.exam_type,
                    p.total_marks, p.status, p.paper_hash, p.submitted_at, p.approved_at,
                    f.full_name AS faculty_name, f.department_id AS faculty_department
             FROM faculty_exam_papers p JOIN users f ON f.user_id = p.faculty_id
             WHERE p.paper_id = ?`, [id]);
        if (rows.length === 0) return res.status(404).json({ message: "Paper not found" });
        const paper = rows[0];

        const role = req.user.role_id;
        if (role === 2 && paper.faculty_id !== req.user.user_id) return res.status(403).json({ message: "This is not your paper" });
        if (role === 3) {
            const [me] = await db.query("SELECT department_id FROM users WHERE user_id = ?", [req.user.user_id]);
            if (!me[0] || me[0].department_id === null || me[0].department_id !== paper.faculty_department)
                return res.status(403).json({ message: "This paper belongs to another department" });
        }

        const [questions] = await db.query(
            `SELECT q.question_id, q.question_no, q.question_text, q.marks, q.taxonomy_level,
                    GROUP_CONCAT(c.clo_code ORDER BY c.clo_code) AS clos
             FROM paper_questions q
             LEFT JOIN paper_question_clos qc ON qc.question_id = q.question_id
             LEFT JOIN clos c ON c.clo_id = qc.clo_id
             WHERE q.paper_id = ? GROUP BY q.question_id ORDER BY q.question_no`, [id]);
        const [reviews] = await db.query(
            `SELECT r.review_id, r.decision, r.review_comment, r.reviewed_at, u.full_name AS reviewer_name
             FROM paper_review_history r JOIN users u ON u.user_id = r.reviewer_id
             WHERE r.paper_id = ? ORDER BY r.reviewed_at`, [id]);

        res.json({ message: "Paper retrieved successfully", paper, questions, reviews });
    } catch (error) {
        console.error("Paper detail error:", error.message);
        res.status(500).json({ message: "Failed to retrieve the paper" });
    }
};

module.exports = {
    submitPaper,
    getMyPapers,
    getPendingPapers,
    getApprovedPapers,
    reviewPaper,
    getReviewHistory,
    getPaperDetail
};