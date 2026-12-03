const db = require("../config/db");
const { auditLog } = require("../services/securityService");

// =====================================================
// CURRICULUM ADMIN: programs, courses, CLOs, PLOs, CLO<->PLO mapping
// Admin (role 1) sees every department. HOD (role 3) only their own department.
// =====================================================

const BLOOM = /^(C[1-6]|P[1-7]|A[1-5])$/;   // same rule as utils/paperValidator.js
const CLO_CODE = /^CLO\d{1,2}$/i;
const PLO_CODE = /^PLO\d{1,2}$/i;
const MIN_DESC = 15;

const uid = (req) => req.user.user_id || req.user.id;
const fail = (res, status, message, extra) => res.status(status).json({ message, ...(extra || {}) });
const serverError = (res, e, what) => { console.error("Curriculum admin error:", e.message); return fail(res, 500, "Failed to " + what); };

// null = no restriction (admin); a number = the HOD's department; undefined = HOD without department
async function scopeOf(req) {
    if (req.user.role_id === 1) return null;
    const [r] = await db.query("SELECT department_id FROM users WHERE user_id = ?", [uid(req)]);
    return r.length && r[0].department_id !== null ? r[0].department_id : undefined;
}

// Loads a program and checks access. Returns program row or sends the error and returns null.
async function programFor(req, res, programId, conn = db) {
    const scope = await scopeOf(req);
    if (scope === undefined) { fail(res, 403, "Your account has no department assigned"); return null; }
    const [rows] = await conn.query(
        `SELECT p.program_id, p.program_name, p.department_id, d.department_name
         FROM programs p JOIN departments d ON d.department_id = p.department_id WHERE p.program_id = ?`, [programId]);
    if (!rows.length) { fail(res, 404, "Program not found"); return null; }
    if (scope !== null && rows[0].department_id !== scope) { fail(res, 403, "This program belongs to another department"); return null; }
    return rows[0];
}
async function courseFor(req, res, courseId) {
    const [rows] = await db.query("SELECT * FROM courses WHERE course_id = ?", [courseId]);
    if (!rows.length) { fail(res, 404, "Course not found"); return null; }
    return (await programFor(req, res, rows[0].program_id)) ? rows[0] : null;
}
async function cloFor(req, res, cloId) {
    const [rows] = await db.query("SELECT * FROM clos WHERE clo_id = ?", [cloId]);
    if (!rows.length) { fail(res, 404, "CLO not found"); return null; }
    return (await courseFor(req, res, rows[0].course_id)) ? rows[0] : null;
}
async function ploFor(req, res, ploId) {
    const [rows] = await db.query("SELECT * FROM plos WHERE plo_id = ?", [ploId]);
    if (!rows.length) { fail(res, 404, "PLO not found"); return null; }
    return (await programFor(req, res, rows[0].program_id)) ? rows[0] : null;
}

// ---------- validation ----------
function checkCourse(b) {
    const errs = [];
    const code = String(b.course_code || "").trim().toUpperCase();
    const name = String(b.course_name || "").trim();
    const ch = Number(b.credit_hours);
    if (!/^[A-Z0-9][A-Z0-9 \-]{1,19}$/.test(code)) errs.push("Course code must be 2-20 letters/digits (e.g. CS-301)");
    if (name.length < 3 || name.length > 150) errs.push("Course name must be 3-150 characters");
    if (!Number.isInteger(ch) || ch < 1 || ch > 6) errs.push("Credit hours must be a whole number from 1 to 6");
    return { errs, value: { course_code: code, course_name: name, credit_hours: ch } };
}
function checkClo(b) {
    const errs = [];
    const code = String(b.clo_code || "").trim().toUpperCase();
    const desc = String(b.clo_description || "").trim();
    const lvl = String(b.taxonomy_level || "").trim().toUpperCase();
    if (!CLO_CODE.test(code)) errs.push("CLO code must look like CLO1, CLO2, ...");
    if (desc.length < MIN_DESC) errs.push(`CLO description must be at least ${MIN_DESC} characters`);
    if (desc.length > 500) errs.push("CLO description is too long (max 500)");
    if (!BLOOM.test(lvl)) errs.push("Taxonomy level must be C1-C6, P1-P7 or A1-A5");
    const kw = b.taxonomy_keywords ? String(b.taxonomy_keywords).trim().slice(0, 500) : null;
    return { errs, value: { clo_code: code, clo_description: desc, taxonomy_level: lvl, taxonomy_keywords: kw } };
}
function checkPlo(b) {
    const errs = [];
    const code = String(b.plo_code || "").trim().toUpperCase();
    const desc = String(b.plo_description || "").trim();
    if (!PLO_CODE.test(code)) errs.push("PLO code must look like PLO1, PLO2, ...");
    if (desc.length < MIN_DESC) errs.push(`PLO description must be at least ${MIN_DESC} characters`);
    if (desc.length > 500) errs.push("PLO description is too long (max 500)");
    return { errs, value: { plo_code: code, plo_description: desc } };
}
const dupMsg = (e, msg) => (e && e.code === "ER_DUP_ENTRY" ? msg : null);

// ---------- programs ----------
const listPrograms = async (req, res) => {
    try {
        const scope = await scopeOf(req);
        if (scope === undefined) return fail(res, 403, "Your account has no department assigned");
        const [rows] = await db.query(
            `SELECT p.program_id, p.program_name, p.department_id, d.department_name,
                    (SELECT COUNT(*) FROM courses c WHERE c.program_id = p.program_id) AS course_count,
                    (SELECT COUNT(*) FROM plos x WHERE x.program_id = p.program_id) AS plo_count
             FROM programs p JOIN departments d ON d.department_id = p.department_id
             ${scope === null ? "" : "WHERE p.department_id = ?"} ORDER BY d.department_name, p.program_name`,
            scope === null ? [] : [scope]);
        res.json({ success: true, data: rows });
    } catch (e) { serverError(res, e, "load programs"); }
};

// GET /programs/:programId/overview : courses (with CLO counts), PLOs, and all mappings
const programOverview = async (req, res) => {
    try {
        const program = await programFor(req, res, req.params.programId);
        if (!program) return;
        const [courses] = await db.query(
            `SELECT c.course_id, c.course_code, c.course_name, c.credit_hours, COUNT(cl.clo_id) AS clo_count
             FROM courses c LEFT JOIN clos cl ON cl.course_id = c.course_id
             WHERE c.program_id = ? GROUP BY c.course_id ORDER BY c.course_code`, [program.program_id]);
        const [plos] = await db.query(
            "SELECT plo_id, plo_code, plo_description FROM plos WHERE program_id = ? ORDER BY plo_id", [program.program_id]);
        res.json({ success: true, program, courses, plos });
    } catch (e) { serverError(res, e, "load program"); }
};

// ---------- courses ----------
const createCourse = async (req, res) => {
    try {
        const program = await programFor(req, res, req.params.programId);
        if (!program) return;
        const { errs, value } = checkCourse(req.body || {});
        if (errs.length) return fail(res, 400, errs[0], { errors: errs });
        try {
            const [r] = await db.query(
                "INSERT INTO courses (program_id, course_code, course_name, credit_hours) VALUES (?,?,?,?)",
                [program.program_id, value.course_code, value.course_name, value.credit_hours]);
            await auditLog(uid(req), "COURSE_CREATED", "Course", r.insertId, value.course_code, req.ip);
            res.status(201).json({ success: true, message: "Course created", course_id: r.insertId });
        } catch (e) {
            const m = dupMsg(e, `Course code ${value.course_code} already exists`);
            if (m) return fail(res, 409, m);
            throw e;
        }
    } catch (e) { serverError(res, e, "create course"); }
};

const updateCourse = async (req, res) => {
    try {
        const course = await courseFor(req, res, req.params.id);
        if (!course) return;
        const { errs, value } = checkCourse({ ...course, ...(req.body || {}) });
        if (errs.length) return fail(res, 400, errs[0], { errors: errs });
        try {
            await db.query("UPDATE courses SET course_code=?, course_name=?, credit_hours=? WHERE course_id=?",
                [value.course_code, value.course_name, value.credit_hours, course.course_id]);
        } catch (e) {
            const m = dupMsg(e, `Course code ${value.course_code} already exists`);
            if (m) return fail(res, 409, m);
            throw e;
        }
        await auditLog(uid(req), "COURSE_UPDATED", "Course", course.course_id, value.course_code, req.ip);
        res.json({ success: true, message: "Course updated" });
    } catch (e) { serverError(res, e, "update course"); }
};

const deleteCourse = async (req, res) => {
    try {
        const course = await courseFor(req, res, req.params.id);
        if (!course) return;
        const [[u]] = await db.query(
            `SELECT (SELECT COUNT(*) FROM faculty_exam_papers WHERE course_id = ?) AS papers,
                    (SELECT COUNT(*) FROM enrollments WHERE course_id = ?) AS enrollments,
                    (SELECT COUNT(*) FROM course_assignments WHERE course_id = ?) AS assignments,
                    (SELECT COUNT(*) FROM student_results WHERE course_id = ?) AS results`,
            [course.course_id, course.course_id, course.course_id, course.course_id]);
        const used = [];
        if (u.papers) used.push(`${u.papers} paper(s)`);
        if (u.enrollments) used.push(`${u.enrollments} enrollment(s)`);
        if (u.assignments) used.push(`${u.assignments} faculty assignment(s)`);
        if (u.results) used.push(`${u.results} result(s)`);
        if (used.length) return fail(res, 409, `Cannot delete ${course.course_code}: it has ${used.join(", ")}.`);
        await db.query("DELETE FROM courses WHERE course_id = ?", [course.course_id]);
        await auditLog(uid(req), "COURSE_DELETED", "Course", course.course_id, course.course_code, req.ip);
        res.json({ success: true, message: "Course deleted" });
    } catch (e) { serverError(res, e, "delete course"); }
};

// GET /courses/:id : course + CLOs with mapped plo_ids
const getCourse = async (req, res) => {
    try {
        const course = await courseFor(req, res, req.params.id);
        if (!course) return;
        const [clos] = await db.query(
            `SELECT clo_id, clo_code, clo_description, taxonomy_level, taxonomy_keywords,
                    (SELECT COUNT(*) FROM paper_question_clos q WHERE q.clo_id = clos.clo_id) AS question_uses
             FROM clos WHERE course_id = ? ORDER BY clo_id`, [course.course_id]);
        const [maps] = await db.query(
            "SELECT m.clo_id, m.plo_id FROM clo_plo_mapping m JOIN clos c ON c.clo_id = m.clo_id WHERE c.course_id = ?",
            [course.course_id]);
        res.json({ success: true, course,
            clos: clos.map(c => ({ ...c, plo_ids: maps.filter(m => m.clo_id === c.clo_id).map(m => m.plo_id) })) });
    } catch (e) { serverError(res, e, "load course"); }
};

// ---------- CLOs ----------
const createClo = async (req, res) => {
    try {
        const course = await courseFor(req, res, req.params.courseId);
        if (!course) return;
        const { errs, value } = checkClo(req.body || {});
        if (errs.length) return fail(res, 400, errs[0], { errors: errs });
        try {
            const [r] = await db.query(
                "INSERT INTO clos (course_id, clo_code, clo_description, taxonomy_level, taxonomy_keywords) VALUES (?,?,?,?,?)",
                [course.course_id, value.clo_code, value.clo_description, value.taxonomy_level, value.taxonomy_keywords]);
            await auditLog(uid(req), "CLO_CREATED", "CLO", r.insertId, `${course.course_code} ${value.clo_code}`, req.ip);
            res.status(201).json({ success: true, message: "CLO created", clo_id: r.insertId });
        } catch (e) {
            const m = dupMsg(e, `${value.clo_code} already exists in ${course.course_code}`);
            if (m) return fail(res, 409, m);
            throw e;
        }
    } catch (e) { serverError(res, e, "create CLO"); }
};

const updateClo = async (req, res) => {
    try {
        const clo = await cloFor(req, res, req.params.id);
        if (!clo) return;
        const { errs, value } = checkClo({ ...clo, ...(req.body || {}) });
        if (errs.length) return fail(res, 400, errs[0], { errors: errs });
        try {
            await db.query("UPDATE clos SET clo_code=?, clo_description=?, taxonomy_level=?, taxonomy_keywords=? WHERE clo_id=?",
                [value.clo_code, value.clo_description, value.taxonomy_level, value.taxonomy_keywords, clo.clo_id]);
        } catch (e) {
            const m = dupMsg(e, `${value.clo_code} already exists in this course`);
            if (m) return fail(res, 409, m);
            throw e;
        }
        await auditLog(uid(req), "CLO_UPDATED", "CLO", clo.clo_id, value.clo_code, req.ip);
        res.json({ success: true, message: "CLO updated" });
    } catch (e) { serverError(res, e, "update CLO"); }
};

const deleteClo = async (req, res) => {
    try {
        const clo = await cloFor(req, res, req.params.id);
        if (!clo) return;
        const [[u]] = await db.query("SELECT COUNT(*) AS n FROM paper_question_clos WHERE clo_id = ?", [clo.clo_id]);
        if (u.n) return fail(res, 409, `Cannot delete ${clo.clo_code}: it is used by ${u.n} paper question(s).`);
        await db.query("DELETE FROM clos WHERE clo_id = ?", [clo.clo_id]);
        await auditLog(uid(req), "CLO_DELETED", "CLO", clo.clo_id, clo.clo_code, req.ip);
        res.json({ success: true, message: "CLO deleted" });
    } catch (e) { serverError(res, e, "delete CLO"); }
};

// ---------- PLOs ----------
const createPlo = async (req, res) => {
    try {
        const program = await programFor(req, res, req.params.programId);
        if (!program) return;
        const { errs, value } = checkPlo(req.body || {});
        if (errs.length) return fail(res, 400, errs[0], { errors: errs });
        try {
            const [r] = await db.query("INSERT INTO plos (program_id, plo_code, plo_description) VALUES (?,?,?)",
                [program.program_id, value.plo_code, value.plo_description]);
            await auditLog(uid(req), "PLO_CREATED", "PLO", r.insertId, value.plo_code, req.ip);
            res.status(201).json({ success: true, message: "PLO created", plo_id: r.insertId });
        } catch (e) {
            const m = dupMsg(e, `${value.plo_code} already exists in this program`);
            if (m) return fail(res, 409, m);
            throw e;
        }
    } catch (e) { serverError(res, e, "create PLO"); }
};

const updatePlo = async (req, res) => {
    try {
        const plo = await ploFor(req, res, req.params.id);
        if (!plo) return;
        const { errs, value } = checkPlo({ ...plo, ...(req.body || {}) });
        if (errs.length) return fail(res, 400, errs[0], { errors: errs });
        try {
            await db.query("UPDATE plos SET plo_code=?, plo_description=? WHERE plo_id=?",
                [value.plo_code, value.plo_description, plo.plo_id]);
        } catch (e) {
            const m = dupMsg(e, `${value.plo_code} already exists in this program`);
            if (m) return fail(res, 409, m);
            throw e;
        }
        await auditLog(uid(req), "PLO_UPDATED", "PLO", plo.plo_id, value.plo_code, req.ip);
        res.json({ success: true, message: "PLO updated" });
    } catch (e) { serverError(res, e, "update PLO"); }
};

const deletePlo = async (req, res) => {
    try {
        const plo = await ploFor(req, res, req.params.id);
        if (!plo) return;
        const [[u]] = await db.query("SELECT COUNT(*) AS n FROM clo_plo_mapping WHERE plo_id = ?", [plo.plo_id]);
        if (u.n && req.query.force !== "1") {
            return fail(res, 409, `Cannot delete ${plo.plo_code}: ${u.n} CLO mapping(s) point to it. Remove the mappings first.`);
        }
        await db.query("DELETE FROM plos WHERE plo_id = ?", [plo.plo_id]);
        await auditLog(uid(req), "PLO_DELETED", "PLO", plo.plo_id, plo.plo_code, req.ip);
        res.json({ success: true, message: "PLO deleted" });
    } catch (e) { serverError(res, e, "delete PLO"); }
};

// ---------- mapping ----------
// PUT /mapping  { clo_id, plo_id, mapped }  - one toggle
const setMapping = async (req, res) => {
    try {
        const { clo_id, plo_id, mapped } = req.body || {};
        const clo = await cloFor(req, res, clo_id);
        if (!clo) return;
        const plo = await ploFor(req, res, plo_id);
        if (!plo) return;
        const [[c]] = await db.query(
            "SELECT p.program_id FROM courses c JOIN programs p ON p.program_id = c.program_id WHERE c.course_id = ?", [clo.course_id]);
        if (c.program_id !== plo.program_id) return fail(res, 400, "CLO and PLO belong to different programs");
        if (mapped) await db.query("INSERT IGNORE INTO clo_plo_mapping (clo_id, plo_id) VALUES (?,?)", [clo.clo_id, plo.plo_id]);
        else await db.query("DELETE FROM clo_plo_mapping WHERE clo_id = ? AND plo_id = ?", [clo.clo_id, plo.plo_id]);
        await auditLog(uid(req), mapped ? "CLO_PLO_MAPPED" : "CLO_PLO_UNMAPPED", "CLO", clo.clo_id,
            `${clo.clo_code} - ${plo.plo_code}`, req.ip);
        res.json({ success: true, message: mapped ? "Mapped" : "Unmapped" });
    } catch (e) { serverError(res, e, "save mapping"); }
};

// ---------- export / import ----------
const CSV_COLS = ["course_code", "course_name", "credit_hours", "clo_code", "clo_description", "taxonomy_level", "plo_codes"];
const csvQuote = (v) => '"' + String(v === null || v === undefined ? "" : v).replace(/"/g, '""') + '"';

async function flatCurriculum(programId) {
    const [rows] = await db.query(
        `SELECT c.course_code, c.course_name, c.credit_hours, cl.clo_code, cl.clo_description, cl.taxonomy_level,
                GROUP_CONCAT(p.plo_code ORDER BY p.plo_id SEPARATOR ';') AS plo_codes
         FROM courses c LEFT JOIN clos cl ON cl.course_id = c.course_id
         LEFT JOIN clo_plo_mapping m ON m.clo_id = cl.clo_id LEFT JOIN plos p ON p.plo_id = m.plo_id
         WHERE c.program_id = ? GROUP BY c.course_id, cl.clo_id ORDER BY c.course_code, cl.clo_id`, [programId]);
    return rows;
}

const exportCurriculum = async (req, res) => {
    try {
        const program = await programFor(req, res, req.params.programId);
        if (!program) return;
        const rows = await flatCurriculum(program.program_id);
        const [plos] = await db.query("SELECT plo_code, plo_description FROM plos WHERE program_id = ? ORDER BY plo_id", [program.program_id]);
        await auditLog(uid(req), "CURRICULUM_EXPORTED", "Program", program.program_id, req.query.format === "csv" ? "csv" : "json", req.ip);
        if (req.query.format === "csv") {
            const lines = [CSV_COLS.join(",")].concat(rows.map(r => CSV_COLS.map(k => csvQuote(r[k])).join(",")));
            res.set({ "Content-Type": "text/csv", "Content-Disposition": 'attachment; filename="curriculum.csv"' });
            return res.send(lines.join("\n"));
        }
        res.set({ "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="curriculum.json"' });
        res.send(JSON.stringify({ program: program.program_name, plos, rows }, null, 2));
    } catch (e) { serverError(res, e, "export curriculum"); }
};

// minimal RFC4180 parser
function parseCsv(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (q) {
            if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
            else if (ch === '"') q = false;
            else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === ",") { row.push(cur); cur = ""; }
        else if (ch === "\n" || ch === "\r") {
            if (ch === "\r" && text[i + 1] === "\n") i++;
            row.push(cur); cur = "";
            if (row.some(c => c.trim() !== "")) rows.push(row);
            row = [];
        } else cur += ch;
    }
    row.push(cur);
    if (row.some(c => c.trim() !== "")) rows.push(row);
    return rows;
}

// Turns the request body into { rows: [objects], plos: [objects] }
function readImportBody(body) {
    if (typeof body.csv === "string") {
        const table = parseCsv(body.csv.replace(/^﻿/, ""));
        if (table.length < 2) throw new Error("CSV needs a header row and at least one data row");
        const head = table[0].map(h => h.trim().toLowerCase());
        for (const need of ["course_code", "course_name", "credit_hours"]) {
            if (!head.includes(need)) throw new Error(`CSV is missing the "${need}" column`);
        }
        return { rows: table.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()]))), plos: [] };
    }
    if (Array.isArray(body.rows)) return { rows: body.rows, plos: Array.isArray(body.plos) ? body.plos : [] };
    throw new Error('Send {"csv": "<text>"} or {"rows": [...], "plos": [...]}');
}

// Validates every row. Returns { errors:[{row,message}], plan }
async function planImport(conn, program, body) {
    const { rows, plos } = readImportBody(body);
    if (rows.length === 0 && plos.length === 0) throw new Error("Nothing to import");
    if (rows.length > 2000) throw new Error("Too many rows (max 2000)");
    const errors = [];
    const err = (row, message) => errors.push({ row, message });

    const [ploRows] = await conn.query("SELECT plo_code FROM plos WHERE program_id = ?", [program.program_id]);
    const knownPlos = new Set(ploRows.map(p => p.plo_code));
    const newPlos = new Map();
    plos.forEach((p, i) => {
        const { errs, value } = checkPlo(p || {});
        errs.forEach(m => err(`PLO ${i + 1}`, m));
        if (!errs.length) { newPlos.set(value.plo_code, value); knownPlos.add(value.plo_code); }
    });

    const [courseRows] = await conn.query("SELECT course_id, program_id, course_code FROM courses");
    const byCode = new Map(courseRows.map(c => [c.course_code, c]));
    const courses = new Map();   // code -> {value, clos: Map}
    const seenClo = new Set();
    rows.forEach((r, i) => {
        const n = i + 1;
        const c = checkCourse(r || {});
        c.errs.forEach(m => err(n, m));
        const code = c.value.course_code;
        const existing = byCode.get(code);
        if (existing && existing.program_id !== program.program_id) err(n, `Course ${code} already exists in another program`);
        if (!c.errs.length && !courses.has(code)) courses.set(code, { value: c.value, existing, clos: new Map() });
        else if (!c.errs.length) {
            const prev = courses.get(code).value;
            if (prev.course_name !== c.value.course_name || prev.credit_hours !== c.value.credit_hours) {
                err(n, `Course ${code} appears with different name or credit hours`);
            }
        }
        const hasClo = String(r.clo_code || "").trim() !== "" || String(r.clo_description || "").trim() !== "";
        if (hasClo && !c.errs.length) {
            const k = checkClo(r);
            k.errs.forEach(m => err(n, m));
            const key = code + "/" + k.value.clo_code;
            if (seenClo.has(key)) err(n, `Duplicate ${k.value.clo_code} for ${code}`);
            seenClo.add(key);
            const mapped = String(r.plo_codes || "").split(/[;|\s]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
            mapped.forEach(pc => { if (!knownPlos.has(pc)) err(n, `Unknown PLO "${pc}" for this program`); });
            if (!k.errs.length) courses.get(code).clos.set(k.value.clo_code, { value: k.value, plo_codes: mapped });
        }
    });
    return { errors, plan: { newPlos: [...newPlos.values()], courses: [...courses.values()] }, rowCount: rows.length };
}

// POST /programs/:programId/import  { csv | rows[, plos], dry_run }
const importCurriculum = async (req, res) => {
    let conn;
    try {
        const program = await programFor(req, res, req.params.programId);
        if (!program) return;
        conn = await db.getConnection();
        let result;
        try { result = await planImport(conn, program, req.body || {}); }
        catch (e) { conn.release(); conn = null; return fail(res, 400, e.message); }
        const { errors, plan, rowCount } = result;
        const summary = {
            rows: rowCount, courses: plan.courses.length, new_plos: plan.newPlos.length,
            clos: plan.courses.reduce((s, c) => s + c.clos.size, 0)
        };
        if (req.body.dry_run) { conn.release(); conn = null; return res.json({ success: errors.length === 0, dry_run: true, errors, summary }); }
        if (errors.length) { conn.release(); conn = null; return fail(res, 422, `Import rejected: ${errors.length} error(s). Fix them and try again.`, { errors, summary }); }

        await conn.beginTransaction();
        try {
            for (const p of plan.newPlos) {
                await conn.query(
                    "INSERT INTO plos (program_id, plo_code, plo_description) VALUES (?,?,?) ON DUPLICATE KEY UPDATE plo_description = VALUES(plo_description)",
                    [program.program_id, p.plo_code, p.plo_description]);
            }
            const [pl] = await conn.query("SELECT plo_id, plo_code FROM plos WHERE program_id = ?", [program.program_id]);
            const ploId = new Map(pl.map(p => [p.plo_code, p.plo_id]));
            for (const c of plan.courses) {
                let courseId = c.existing ? c.existing.course_id : null;
                if (courseId) {
                    await conn.query("UPDATE courses SET course_name=?, credit_hours=? WHERE course_id=?",
                        [c.value.course_name, c.value.credit_hours, courseId]);
                } else {
                    const [r] = await conn.query("INSERT INTO courses (program_id, course_code, course_name, credit_hours) VALUES (?,?,?,?)",
                        [program.program_id, c.value.course_code, c.value.course_name, c.value.credit_hours]);
                    courseId = r.insertId;
                }
                for (const k of c.clos.values()) {
                    await conn.query(
                        `INSERT INTO clos (course_id, clo_code, clo_description, taxonomy_level, taxonomy_keywords) VALUES (?,?,?,?,?)
                         ON DUPLICATE KEY UPDATE clo_description=VALUES(clo_description), taxonomy_level=VALUES(taxonomy_level),
                         taxonomy_keywords=COALESCE(VALUES(taxonomy_keywords), taxonomy_keywords)`,
                        [courseId, k.value.clo_code, k.value.clo_description, k.value.taxonomy_level, k.value.taxonomy_keywords]);
                    const [[cl]] = await conn.query("SELECT clo_id FROM clos WHERE course_id=? AND clo_code=?", [courseId, k.value.clo_code]);
                    for (const pc of k.plo_codes) {
                        await conn.query("INSERT IGNORE INTO clo_plo_mapping (clo_id, plo_id) VALUES (?,?)", [cl.clo_id, ploId.get(pc)]);
                    }
                }
            }
            await conn.commit();
        } catch (e) { await conn.rollback(); throw e; }
        await auditLog(uid(req), "CURRICULUM_IMPORTED", "Program", program.program_id,
            `${summary.courses} courses, ${summary.clos} CLOs, ${summary.new_plos} PLOs`, req.ip);
        res.json({ success: true, dry_run: false, message: "Curriculum imported", errors: [], summary });
    } catch (e) { serverError(res, e, "import curriculum"); }
    finally { if (conn) conn.release(); }
};

module.exports = {
    listPrograms, programOverview, createCourse, updateCourse, deleteCourse, getCourse,
    createClo, updateClo, deleteClo, createPlo, updatePlo, deletePlo, setMapping,
    exportCurriculum, importCurriculum
};
