const db = require("../config/db");

// GET /api/curriculum/courses?q=web   - all courses (optional search by code or name)
const listCourses = async (req, res) => {
    try {
        const q = `%${(req.query.q || "").trim()}%`;
        const [rows] = await db.query(
            `SELECT c.course_id, c.course_code, c.course_name, c.credit_hours, COUNT(cl.clo_id) AS clo_count
             FROM courses c LEFT JOIN clos cl ON cl.course_id = c.course_id
             WHERE c.course_code LIKE ? OR c.course_name LIKE ?
             GROUP BY c.course_id ORDER BY c.course_code`, [q, q]);
        res.json({ success: true, data: rows });
    } catch (e) {
        console.error("Curriculum error:", e.message);
        res.status(500).json({ message: "Failed to load courses" });
    }
};

// GET /api/curriculum/courses/:id   - one course with its CLOs and mapped PLOs
const getCourse = async (req, res) => {
    try {
        const [courses] = await db.query(
            "SELECT course_id, course_code, course_name, credit_hours FROM courses WHERE course_id = ?",
            [req.params.id]);
        if (courses.length === 0) return res.status(404).json({ message: "Course not found" });

        const [clos] = await db.query(
            `SELECT cl.clo_id, cl.clo_code, cl.clo_description,
                    GROUP_CONCAT(p.plo_code ORDER BY p.plo_id) AS plos
             FROM clos cl
             LEFT JOIN clo_plo_mapping m ON m.clo_id = cl.clo_id
             LEFT JOIN plos p ON p.plo_id = m.plo_id
             WHERE cl.course_id = ? GROUP BY cl.clo_id ORDER BY cl.clo_id`, [req.params.id]);

        res.json({ success: true, course: courses[0],
                   clos: clos.map(c => ({ ...c, plos: c.plos ? c.plos.split(",") : [] })) });
    } catch (e) {
        console.error("Curriculum error:", e.message);
        res.status(500).json({ message: "Failed to load course" });
    }
};

// GET /api/curriculum/plos
const listPlos = async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT plo_id, plo_code, plo_description FROM plos ORDER BY program_id, plo_id");
        res.json({ success: true, data: rows });
    } catch (e) {
        res.status(500).json({ message: "Failed to load PLOs" });
    }
};

module.exports = { listCourses, getCourse, listPlos };
