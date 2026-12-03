// Result helpers: grading from grading_scheme, canonical result hash, GPA / CGPA.
const c = require("../utils/crypto");

// grade for a percentage, read from the grading_scheme table (highest min_percentage that fits)
async function gradeFor(conn, percentage) {
    const [rows] = await conn.query(
        `SELECT grade_letter, grade_points FROM grading_scheme
         WHERE min_percentage <= ? ORDER BY min_percentage DESC LIMIT 1`, [percentage]);
    if (rows.length === 0) return { grade: "F", grade_points: 0 };
    return { grade: rows[0].grade_letter, grade_points: Number(rows[0].grade_points) };
}

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// Canonical fingerprint of a result: the same fields always give the same SHA-256
function resultHash(r) {
    return c.sha256(JSON.stringify([
        "result-v1", Number(r.result_id), Number(r.student_id), String(r.registration_no || ""),
        Number(r.course_id), String(r.course_code || ""), Number(r.semester_id),
        Number(r.marks_obtained).toFixed(2), Number(r.total_marks).toFixed(2),
        String(r.grade), Number(r.grade_points).toFixed(2)]));
}
const resultMessage = (hash, resultId) => `result:${hash}:${resultId}:Approved`;

// Rebuilds student_gpa for one student from all Published results.
// GPA = sum(grade_points * credit_hours) / sum(credit_hours) per semester,
// CGPA = the same over every semester up to and including that one.
async function recomputeGpa(conn, studentId) {
    const [rows] = await conn.query(
        `SELECT r.semester_id, r.grade_points, c.credit_hours
         FROM student_results r JOIN courses c ON c.course_id = r.course_id
         JOIN semesters s ON s.semester_id = r.semester_id
         WHERE r.student_id = ? AND r.status = 'Published' AND r.grade_points IS NOT NULL
         ORDER BY s.start_date, s.semester_id`, [studentId]);
    const order = [];
    const by = new Map();
    for (const r of rows) {
        if (!by.has(r.semester_id)) { by.set(r.semester_id, []); order.push(r.semester_id); }
        by.get(r.semester_id).push(r);
    }
    let cumPts = 0, cumCh = 0;
    const out = [];
    for (const sid of order) {
        let pts = 0, ch = 0;
        for (const r of by.get(sid)) { pts += Number(r.grade_points) * Number(r.credit_hours); ch += Number(r.credit_hours); }
        cumPts += pts; cumCh += ch;
        const gpa = ch ? round2(pts / ch) : 0;
        const cgpa = cumCh ? round2(cumPts / cumCh) : 0;
        await conn.query(
            `INSERT INTO student_gpa (student_id, semester_id, semester_credit_hours, gpa, cgpa)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE semester_credit_hours = VALUES(semester_credit_hours),
                                     gpa = VALUES(gpa), cgpa = VALUES(cgpa)`,
            [studentId, sid, ch, gpa, cgpa]);
        out.push({ semester_id: sid, credit_hours: ch, gpa, cgpa });
    }
    return out;
}

module.exports = { gradeFor, round2, resultHash, resultMessage, recomputeGpa };
