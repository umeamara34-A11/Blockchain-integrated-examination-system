const db = require("../config/db");
const { hodSameDepartment } = require("../utils/department");

// GET /api/notifications  - latest 50 notifications of the logged-in user
const getMyNotifications = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT notification_id, title, message, is_read, created_at
             FROM notifications WHERE user_id = ?
             ORDER BY created_at DESC, notification_id DESC LIMIT 50`,
            [req.user.user_id]);
        res.json({ success: true, data: rows });
    } catch (e) {
        console.error("Notification error:", e.message);
        res.status(500).json({ message: "Failed to load notifications" });
    }
};

// PATCH /api/notifications/:id/read
const markRead = async (req, res) => {
    try {
        await db.query(
            "UPDATE notifications SET is_read = TRUE WHERE notification_id = ? AND user_id = ?",
            [req.params.id, req.user.user_id]);
        res.json({ success: true, message: "Marked as read" });
    } catch (e) {
        res.status(500).json({ message: "Failed to update notification" });
    }
};

// GET /api/papers/:paper_id/report  - CLO / PLO alignment report (HOD and the paper's faculty)
const getAlignmentReport = async (req, res) => {
    try {
        const { paper_id } = req.params;

        const [papers] = await db.query(
            `SELECT paper_id, faculty_id, course_id, course_code, course_name, exam_type, total_marks, status
             FROM faculty_exam_papers WHERE paper_id = ?`, [paper_id]);
        if (papers.length === 0) return res.status(404).json({ message: "Paper not found" });
        const paper = papers[0];

        if (req.user.role_id === 2 && paper.faculty_id !== req.user.user_id) {
            return res.status(403).json({ message: "You can only view your own papers" });
        }
        if (req.user.role_id === 3 && !(await hodSameDepartment(req.user.user_id, paper.faculty_id))) {
            return res.status(403).json({ message: "This paper belongs to another department" });
        }

        const [rows] = await db.query(
            `SELECT pq.question_no AS q_no, pq.marks, c.clo_id, c.clo_code, c.clo_description
             FROM paper_questions pq
             JOIN paper_question_clos pqc ON pqc.question_id = pq.question_id
             JOIN clos c ON c.clo_id = pqc.clo_id
             WHERE pq.paper_id = ? ORDER BY pq.question_no`, [paper_id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: "No question mapping saved for this paper" });
        }

        const [plos] = await db.query(
            `SELECT m.clo_id, p.plo_code
             FROM clo_plo_mapping m JOIN plos p ON p.plo_id = m.plo_id
             WHERE m.clo_id IN (?)`, [[...new Set(rows.map(r => r.clo_id))]]);

        const perQuestion = {};
        rows.forEach(r => (perQuestion[r.q_no] = perQuestion[r.q_no] || { marks: r.marks, clos: [] }).clos.push(r.clo_id));

        const cloReport = {};
        const ploReport = {};
        rows.forEach(r => {
            const share = r.marks / perQuestion[r.q_no].clos.length;   // marks split between CLOs
            const c = cloReport[r.clo_code] = cloReport[r.clo_code] ||
                { clo_code: r.clo_code, description: r.clo_description, questions: [], marks: 0 };
            c.questions.push(`Q${r.q_no}`);
            c.marks += share;
            plos.filter(p => p.clo_id === r.clo_id).forEach(p => {
                ploReport[p.plo_code] = (ploReport[p.plo_code] || 0) + share;
            });
        });

        const total = Number(paper.total_marks);
        res.json({
            success: true,
            paper,
            clo_coverage: Object.values(cloReport).map(c => ({
                ...c, marks: c.marks, percent: Math.round((c.marks / total) * 100) })),
            plo_coverage: Object.entries(ploReport).map(([plo_code, marks]) => ({
                plo_code, marks, percent: Math.round((marks / total) * 100) }))
        });
    } catch (e) {
        console.error("Report error:", e.message);
        res.status(500).json({ message: "Failed to generate report" });
    }
};

module.exports = { getMyNotifications, markRead, getAlignmentReport };
