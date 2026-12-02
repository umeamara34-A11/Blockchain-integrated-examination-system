// Which faculty member teaches which course in which semester.
// A faculty member can only submit an exam paper for a course assigned to them.
const db = require("../config/db");
const { auditLog } = require("../services/securityService");

// Accepts only whole numbers above 0
const toId = (value) => {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? n : null;
};

// Department of a user (null = no department, so no restriction)
async function departmentOf(userId) {
    const [rows] = await db.query("SELECT department_id FROM users WHERE user_id = ?", [userId]);
    return rows.length ? rows[0].department_id : null;
}

const LIST_SQL =
    `SELECT a.assignment_id, a.course_id, c.course_code, c.course_name,
            a.faculty_id, u.full_name AS faculty_name,
            a.semester_id, s.semester_name
     FROM course_assignments a
     JOIN courses c   ON c.course_id = a.course_id
     JOIN users u     ON u.user_id = a.faculty_id
     JOIN semesters s ON s.semester_id = a.semester_id`;

// POST /api/assignments   (Admin or HOD)
const assignCourse = async (req, res) => {
    try {
        const body = req.body || {};
        const course_id = toId(body.course_id);
        const faculty_id = toId(body.faculty_id);
        const semester_id = toId(body.semester_id);

        if (!course_id || !faculty_id || !semester_id) {
            return res.status(400).json({
                message: "course_id, faculty_id and semester_id must be valid numbers"
            });
        }

        const [faculty] = await db.query(
            "SELECT user_id, department_id FROM users WHERE user_id = ? AND role_id = 2 AND status = 'Active'",
            [faculty_id]
        );
        if (faculty.length === 0) {
            return res.status(404).json({ message: "Active faculty member not found" });
        }

        // A HOD can only assign courses to faculty of the same department
        if (req.user.role_id === 3) {
            const hodDept = await departmentOf(req.user.user_id);
            if (hodDept !== null && hodDept !== faculty[0].department_id) {
                return res.status(403).json({ message: "This faculty member is in another department" });
            }
        }

        const [course] = await db.query("SELECT course_id FROM courses WHERE course_id = ?", [course_id]);
        if (course.length === 0) {
            return res.status(404).json({ message: "Course not found" });
        }

        const [semester] = await db.query("SELECT semester_id FROM semesters WHERE semester_id = ?", [semester_id]);
        if (semester.length === 0) {
            return res.status(404).json({ message: "Semester not found" });
        }

        const [existing] = await db.query(
            "SELECT assignment_id FROM course_assignments WHERE course_id = ? AND faculty_id = ? AND semester_id = ?",
            [course_id, faculty_id, semester_id]
        );
        if (existing.length > 0) {
            return res.status(409).json({ message: "This course is already assigned to this faculty member" });
        }

        const [result] = await db.query(
            "INSERT INTO course_assignments (course_id, faculty_id, semester_id) VALUES (?, ?, ?)",
            [course_id, faculty_id, semester_id]
        );

        await auditLog(req.user.user_id, "COURSE_ASSIGNED", "Assignment", result.insertId,
            `course ${course_id}, faculty ${faculty_id}, semester ${semester_id}`, req.ip);

        res.status(201).json({
            message: "Course assigned successfully",
            assignment_id: result.insertId
        });

    } catch (error) {
        console.error("Assign course error:", error.message);
        res.status(500).json({ message: "Failed to assign the course" });
    }
};

// GET /api/assignments   (Admin or HOD; a HOD sees only their own department)
const listAssignments = async (req, res) => {
    try {
        const where = [];
        const params = [];

        if (req.user.role_id === 3) {
            const hodDept = await departmentOf(req.user.user_id);
            if (hodDept !== null) {
                where.push("u.department_id = ?");
                params.push(hodDept);
            }
        }

        if (req.query.faculty_id && toId(req.query.faculty_id)) {
            where.push("a.faculty_id = ?");
            params.push(toId(req.query.faculty_id));
        }

        const sql = LIST_SQL +
            (where.length ? " WHERE " + where.join(" AND ") : "") +
            " ORDER BY a.assignment_id DESC LIMIT 500";

        const [rows] = await db.query(sql, params);
        res.json({ success: true, data: rows });

    } catch (error) {
        console.error("List assignments error:", error.message);
        res.status(500).json({ message: "Failed to load assignments" });
    }
};

// GET /api/assignments/mine   (Faculty: their own courses)
const myAssignments = async (req, res) => {
    try {
        const [rows] = await db.query(
            LIST_SQL + " WHERE a.faculty_id = ? ORDER BY a.assignment_id DESC",
            [req.user.user_id]
        );
        res.json({ success: true, data: rows });

    } catch (error) {
        console.error("My assignments error:", error.message);
        res.status(500).json({ message: "Failed to load your courses" });
    }
};

// DELETE /api/assignments/:id   (Admin or HOD)
const removeAssignment = async (req, res) => {
    try {
        const id = toId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: "Invalid assignment id" });
        }

        const [rows] = await db.query(
            `SELECT a.assignment_id, u.department_id
             FROM course_assignments a JOIN users u ON u.user_id = a.faculty_id
             WHERE a.assignment_id = ?`,
            [id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ message: "Assignment not found" });
        }

        if (req.user.role_id === 3) {
            const hodDept = await departmentOf(req.user.user_id);
            if (hodDept !== null && hodDept !== rows[0].department_id) {
                return res.status(403).json({ message: "This assignment belongs to another department" });
            }
        }

        await db.query("DELETE FROM course_assignments WHERE assignment_id = ?", [id]);
        await auditLog(req.user.user_id, "COURSE_UNASSIGNED", "Assignment", id, "Assignment removed", req.ip);

        res.json({ message: "Assignment removed" });

    } catch (error) {
        console.error("Remove assignment error:", error.message);
        res.status(500).json({ message: "Failed to remove the assignment" });
    }
};

module.exports = { assignCourse, listAssignments, myAssignments, removeAssignment };