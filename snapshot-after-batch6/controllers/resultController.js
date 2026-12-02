const db = require("../config/db");
const { auditLog } = require("../services/securityService");

// =====================================================
// EXAM CELL: ENTER STUDENT RESULT
// =====================================================

const createStudentResult = async (req, res) => {
    try {
        const {
            student_id,
            paper_id,
            obtained_marks
        } = req.body || {};

        // -------------------------------------------------
        // Validate required fields
        // -------------------------------------------------

        if (
            !student_id ||
            !paper_id ||
            obtained_marks === undefined ||
            obtained_marks === null
        ) {
            return res.status(400).json({
                message: "Student, paper and obtained marks are required"
            });
        }

        // -------------------------------------------------
        // Validate marks
        // -------------------------------------------------

        if (Number(obtained_marks) < 0) {
            return res.status(400).json({
                message: "Obtained marks cannot be negative"
            });
        }

        // -------------------------------------------------
        // Get examination paper
        // -------------------------------------------------

        const [papers] = await db.query(
            `SELECT
                paper_id,
                total_marks,
                status
             FROM faculty_exam_papers
             WHERE paper_id = ?`,
            [paper_id]
        );

        if (papers.length === 0) {
            return res.status(404).json({
                message: "Examination paper not found"
            });
        }

        const paper = papers[0];

        // -------------------------------------------------
        // Only approved papers can have results
        // -------------------------------------------------

        if (paper.status !== "Approved") {
            return res.status(400).json({
                message: "Result can only be entered for an approved paper"
            });
        }

        // -------------------------------------------------
        // Check marks
        // -------------------------------------------------

        if (Number(obtained_marks) > Number(paper.total_marks)) {
            return res.status(400).json({
                message: "Obtained marks cannot exceed total marks"
            });
        }

        // -------------------------------------------------
        // Verify Student
        // -------------------------------------------------

        const [students] = await db.query(
            `SELECT
                user_id,
                role_id,
                full_name
             FROM users
             WHERE user_id = ?
             AND role_id = 5
             AND status = 'Active'`,
            [student_id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: "Active student not found"
            });
        }

        // -------------------------------------------------
        // Calculate percentage
        // -------------------------------------------------

        const percentage =
            (Number(obtained_marks) / Number(paper.total_marks)) * 100;

        // -------------------------------------------------
        // Calculate grade
        // -------------------------------------------------

        let grade;

        if (percentage >= 80) {
            grade = "A";
        } else if (percentage >= 70) {
            grade = "B";
        } else if (percentage >= 60) {
            grade = "C";
        } else if (percentage >= 50) {
            grade = "D";
        } else {
            grade = "F";
        }

        // -------------------------------------------------
        // Calculate result status
        // -------------------------------------------------

        const result_status = percentage >= 50 ? "Pass" : "Fail";

        // -------------------------------------------------
        // Insert result
        // -------------------------------------------------

        const [result] = await db.query(
            `INSERT INTO student_results
            (
                student_id,
                paper_id,
                obtained_marks,
                grade,
                result_status
            )
            VALUES (?, ?, ?, ?, ?)`,
            [
                student_id,
                paper_id,
                obtained_marks,
                grade,
                result_status
            ]
        );

        await auditLog(req.user.user_id, "RESULT_CREATED", "Result", result.insertId,
            `paper ${paper_id}, student ${student_id}, marks ${obtained_marks}, grade ${grade}`, req.ip);
        res.status(201).json({
            message: "Student result created successfully",
            result_id: result.insertId,
            student_id: Number(student_id),
            paper_id: Number(paper_id),
            obtained_marks: Number(obtained_marks),
            total_marks: Number(paper.total_marks),
            percentage: Number(percentage.toFixed(2)),
            grade: grade,
            result_status: result_status
        });

    } catch (error) {
        console.error(
            "Create student result error:",
            error.message
        );

        // Duplicate result
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Result already exists for this student and paper"
            });
        }

        res.status(500).json({
            message: "Failed to create student result"
        });
    }
};


// =====================================================
// STUDENT: VIEW OWN RESULTS
// =====================================================

const getMyResults = async (req, res) => {
    try {
        // Student ID comes from JWT
        const student_id = req.user.user_id;

        const [results] = await db.query(
            `SELECT
                sr.result_id,
                sr.student_id,
                sr.paper_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                p.total_marks,
                sr.obtained_marks,
                ROUND(
                    (sr.obtained_marks / p.total_marks) * 100,
                    2
                ) AS percentage,
                sr.grade,
                sr.result_status,
                sr.created_at
             FROM student_results sr
             INNER JOIN faculty_exam_papers p
                ON sr.paper_id = p.paper_id
             WHERE sr.student_id = ?
             ORDER BY sr.created_at DESC`,
            [student_id]
        );

        res.status(200).json({
            message: "Your results retrieved successfully",
            results: results
        });

    } catch (error) {
        console.error(
            "Get my results error:",
            error.message
        );

        res.status(500).json({
            message: "Failed to retrieve your results"
        });
    }
};


// =====================================================
// EXPORT
// =====================================================

module.exports = {
    createStudentResult,
    getMyResults
};