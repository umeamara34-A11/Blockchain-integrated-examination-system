const db = require("../config/db");
const { validatePaper } = require("../utils/paperValidator");

// Called by submitPaper before the paper is saved.
// Returns { ok: true, questions } or { ok: false, errors }.
async function validateSubmission(req, course_id, course_code, total_marks) {
    const faculty_id = req.user.user_id;
    const errors = [];
    let questions;

    try {
        questions = typeof req.body.questions === "string"
            ? JSON.parse(req.body.questions)
            : req.body.questions;
    } catch (e) {
        return fail(faculty_id, course_code, ["Questions are not valid JSON"]);
    }
    if (!Array.isArray(questions)) {
        return fail(faculty_id, course_code, ["Questions list is required"]);
    }

    const [courses] = await db.query(
        "SELECT course_id, course_code FROM courses WHERE course_id = ?", [course_id]);
    if (courses.length === 0) return fail(faculty_id, course_code, ["Course not found"]);
    if (courses[0].course_code !== course_code) {
        errors.push(`Course code ${course_code} does not match the selected course (${courses[0].course_code})`);
    }

    const [clos] = await db.query(
        "SELECT clo_id, clo_code FROM clos WHERE course_id = ?", [course_id]);
    if (clos.length === 0) errors.push("This course has no CLOs defined yet");

    errors.push(...validatePaper(
        { total_marks, duration_min: req.body.duration_min, questions }, clos));

    if (errors.length > 0) return fail(faculty_id, course_code, errors);
    return { ok: true, questions, clos };
}

async function fail(faculty_id, course_code, errors) {
    await notify(faculty_id, `Paper rejected by automatic check (${course_code})`,
        errors.map((e, i) => `${i + 1}. ${e}`).join("\n"));
    return { ok: false, errors };
}

// Called after the paper row is inserted.
async function saveQuestions(paper_id, questions, clos) {
    const idByCode = new Map(clos.map(c => [c.clo_code, c.clo_id]));
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        for (const q of questions) {
            const [r] = await conn.query(
                `INSERT INTO paper_questions (paper_id, question_no, question_text, marks, taxonomy_level)
                 VALUES (?, ?, ?, ?, ?)`,
                [paper_id, q.no, q.text, q.marks, q.bloom || null]);
            for (const code of new Set(q.clos)) {
                await conn.query(
                    "INSERT INTO paper_question_clos (question_id, clo_id) VALUES (?, ?)",
                    [r.insertId, idByCode.get(code)]);
            }
        }
        await conn.commit();
    } catch (e) {
        await conn.rollback();
        throw e;
    } finally {
        conn.release();
    }
}

async function notify(user_id, title, message) {
    await db.query(
        "INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)",
        [user_id, title, message]);
    require("./mailer").mailUsers(db, [{ user_id, title, message }]);   // fire-and-forget email
}

module.exports = { validateSubmission, saveQuestions, notify };
