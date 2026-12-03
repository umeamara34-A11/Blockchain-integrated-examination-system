// Seeds demo departments, users (one per role), semester, rooms, assignments and enrollments.
// Safe to re-run. Usage: node scripts/seedDemo.js   (then: node scripts/loadCurriculum.js)
require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("../config/db");

const PASSWORD = "Demo@1234";

async function one(sql, params) { const [r] = await db.query(sql, params); return r[0]; }

(async () => {
    // use the existing IT program (the curriculum is loaded into it) and its department
    const prog = await one("SELECT program_id, department_id FROM programs WHERE program_name LIKE '%Information Technology%' ORDER BY program_id LIMIT 1");
    if (!prog) throw new Error("No IT program found. Import Database/blockchain_exam_system_full.sql first.");
    const se = prog.department_id, sePrg = prog.program_id;

    // users: role_id 1 Admin, 2 Faculty, 3 HOD, 4 Exam Cell, 5 Student, 6 Invigilator
    const hash = await bcrypt.hash(PASSWORD, 10);
    const users = [
        [1, "University Admin", "admin@numl.edu.pk", null, null, null],
        [4, "Exam Cell Officer", "examcell@numl.edu.pk", null, null, null],
        [3, "Dr. Kamran Saeed (HOD)", "hod@numl.edu.pk", se, null, null],
        [2, "Ayesha Abbas (Faculty)", "faculty@numl.edu.pk", se, null, null],
        [6, "Ume Amara (Invigilator)", "invigilator@numl.edu.pk", se, null, null],
        [5, "Noor ul Eman Hasnat", "student@numl.edu.pk", se, sePrg, "RCF-50075"],
        [5, "Ali Raza", "student2@numl.edu.pk", se, sePrg, "RCF-50076"],
    ];
    for (const [role, name, email, dept, prog, reg] of users) {
        const ex = await one("SELECT user_id FROM users WHERE email = ?", [email]);
        if (ex) { console.log("exists ", email); continue; }
        await db.query(
            "INSERT INTO users (role_id, department_id, program_id, registration_no, full_name, email, password, status) VALUES (?,?,?,?,?,?,?, 'Active')",
            [role, dept, prog, reg, name, email, hash]);
        console.log("created", email);
    }

    // semester
    let sem = await one("SELECT semester_id FROM semesters WHERE status = 'Active' LIMIT 1");
    if (!sem) {
        const [r] = await db.query("INSERT INTO semesters (semester_name, start_date, end_date, status) VALUES ('Fall 2026','2026-09-01','2027-01-31','Active')");
        sem = { semester_id: r.insertId };
    }

    // rooms
    for (const [n, b, c] of [["Room 101", "Main Block", 40], ["Room 102", "Main Block", 40], ["Exam Hall A", "Exam Block", 120]]) {
        const ex = await one("SELECT room_id FROM rooms WHERE room_name = ?", [n]);
        if (!ex) await db.query("INSERT INTO rooms (room_name, building, capacity) VALUES (?,?,?)", [n, b, c]);
    }

    // assign every course of the program to the demo faculty; enrol demo students; mark fees paid
    const fac = await one("SELECT user_id FROM users WHERE email = 'faculty@numl.edu.pk'");
    const courses = (await db.query("SELECT course_id FROM courses WHERE program_id = ?", [sePrg]))[0];
    for (const c of courses) {
        if (!(await one("SELECT 1 x FROM course_assignments WHERE course_id=? AND semester_id=?", [c.course_id, sem.semester_id])))
            await db.query("INSERT INTO course_assignments (course_id, faculty_id, semester_id) VALUES (?,?,?)", [c.course_id, fac.user_id, sem.semester_id]);
    }
    const studs = (await db.query("SELECT user_id FROM users WHERE role_id = 5"))[0];
    for (const s of studs) {
        if (!(await one("SELECT 1 x FROM student_fee_status WHERE student_id=? AND semester_id=?", [s.user_id, sem.semester_id])))
            await db.query("INSERT INTO student_fee_status (student_id, semester_id, status) VALUES (?,?, 'Paid')", [s.user_id, sem.semester_id]);
        for (const c of courses.slice(0, 5)) {
            if (!(await one("SELECT 1 x FROM enrollments WHERE student_id=? AND course_id=? AND semester_id=?", [s.user_id, c.course_id, sem.semester_id])))
                await db.query("INSERT INTO enrollments (student_id, course_id, semester_id) VALUES (?,?,?)", [s.user_id, c.course_id, sem.semester_id]);
        }
    }
    console.log(`\nDone. All demo accounts use password: ${PASSWORD}`);
    await db.end();
})().catch(async (e) => { console.error(e); try { await db.end(); } catch (_) {} process.exit(1); });
