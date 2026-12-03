// Small read-only lists the frontend needs for dropdowns.
const db = require("../config/db");

const fail = (res, what, e) => { console.error(`Lookup ${what} error:`, e.message); res.status(500).json({ message: `Failed to load ${what}` }); };

// GET /api/lookup/semesters   (any logged-in user)
const semesters = async (req, res) => {
    try {
        const [rows] = await db.query("SELECT semester_id, semester_name, start_date, end_date, status FROM semesters ORDER BY start_date DESC");
        res.json({ success: true, data: rows });
    } catch (e) { fail(res, "semesters", e); }
};

// GET /api/lookup/invigilators   (Admin, Exam Cell) - faculty and invigilators who can take a duty
const invigilators = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT u.user_id, u.full_name, u.email, u.role_id, r.role_name, u.department_id
             FROM users u JOIN roles r ON r.role_id = u.role_id
             WHERE u.role_id IN (2, 6) AND u.status = 'Active' ORDER BY u.full_name`);
        res.json({ success: true, data: rows });
    } catch (e) { fail(res, "invigilators", e); }
};

// GET /api/lookup/students?search=   (Admin, Exam Cell)
const students = async (req, res) => {
    try {
        const q = `%${(req.query.search || "").trim()}%`;
        const [rows] = await db.query(
            `SELECT user_id, full_name, email, registration_no, department_id, program_id
             FROM users WHERE role_id = 5 AND status = 'Active'
               AND (full_name LIKE ? OR registration_no LIKE ? OR email LIKE ?)
             ORDER BY full_name LIMIT 200`, [q, q, q]);
        res.json({ success: true, data: rows });
    } catch (e) { fail(res, "students", e); }
};

// GET /api/lookup/faculty   (Admin, HOD, Exam Cell) - HOD sees only their own department
const faculty = async (req, res) => {
    try {
        let sql = "SELECT user_id, full_name, email, department_id FROM users WHERE role_id = 2 AND status = 'Active'";
        const params = [];
        if (req.user.role_id === 3) {
            sql += " AND department_id = (SELECT department_id FROM users WHERE user_id = ?)";
            params.push(req.user.user_id);
        }
        const [rows] = await db.query(sql + " ORDER BY full_name", params);
        res.json({ success: true, data: rows });
    } catch (e) { fail(res, "faculty", e); }
};

module.exports = { semesters, invigilators, students, faculty };
