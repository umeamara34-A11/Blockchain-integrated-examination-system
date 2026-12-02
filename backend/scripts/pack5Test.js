// Live test of the Invigilator module and the Ledger / Audit routes.
// It uses the test accounts and WRITES test data (a schedule for today, a registration, one attendance record).
// The server must be running. The paper must be Approved.
// Usage:  node scripts/pack5Test.js [paper_id]        (default paper 5)
const BASE = "http://localhost:5000";
const PAPER = Number(process.argv[2] || 5);
const today = new Date().toLocaleDateString("en-CA");   // YYYY-MM-DD in local time

let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "PASS  " : "FAIL  ") + name + (cond ? "" : "  " + extra)); };

async function call(method, path, token, body) {
    try {
        const r = await fetch(BASE + path, {
            method,
            headers: { ...(token ? { Authorization: "Bearer " + token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
            body: body ? JSON.stringify(body) : undefined,
        });
        const type = r.headers.get("content-type") || "";
        let j = null, text = null;
        if (type.includes("json")) { try { j = await r.json(); } catch {} } else { text = await r.text(); }
        return { s: r.status, j, text, type };
    } catch (e) { return { s: 0, j: null, text: null, type: "" }; }
}

async function login(email, password) {
    const r = await call("POST", "/api/users/login", null, { email, password });
    return { token: r.j && r.j.token, user: r.j && r.j.user };
}

(async () => {
    if ((await call("GET", "/api/ledger/blocks")).s === 0) {
        console.log("Server is not running on " + BASE + ". Start it with: npm run dev");
        process.exit(1);
    }

    console.log("-- Login");
    const admin = await login("admin@test.com", "Admin@123");
    const hod = await login("hod@test.com", "HOD@123");
    const cell = await login("examcell@test.com", "ExamCell@123");
    const student = await login("student@test.com", "Student@123");
    const invig = await login("invigilator@test.com", "Invigilator@123");
    ok("all five test accounts log in", !!(admin.token && hod.token && cell.token && student.token && invig.token));
    if (!(admin.token && hod.token && cell.token && student.token && invig.token)) process.exit(1);

    console.log("-- Ledger and audit trail");
    const blocks = await call("GET", "/api/ledger/blocks?limit=5", admin.token);
    ok("admin can list ledger blocks", blocks.s === 200 && Array.isArray(blocks.j.blocks));
    ok("HOD and Exam Cell can list ledger blocks", (await call("GET", "/api/ledger/blocks", hod.token)).s === 200 && (await call("GET", "/api/ledger/blocks", cell.token)).s === 200);
    ok("a student cannot list ledger blocks (403)", (await call("GET", "/api/ledger/blocks", student.token)).s === 403);
    const chain = await call("GET", "/api/ledger/verify", cell.token);
    ok("the whole ledger verifies", chain.s === 200 && chain.j.ledger.intact === true, JSON.stringify(chain.j && chain.j.ledger));
    ok("the audit trail verifies", chain.s === 200 && chain.j.audit_trail.intact === true, JSON.stringify(chain.j && chain.j.audit_trail));
    ok("admin can read the audit logs", (await call("GET", "/api/audit-logs?limit=5", admin.token)).s === 200);
    ok("Exam Cell cannot read the audit logs (403)", (await call("GET", "/api/audit-logs", cell.token)).s === 403);
    const csv = await call("GET", "/api/audit-logs/export", admin.token);
    ok("audit export is a CSV file", csv.s === 200 && csv.type.includes("text/csv") && csv.text.startsWith("log_id,user_id,action"));

    console.log("-- Exam set-up for attendance");
    ok("a student cannot open invigilator routes (403)", (await call("GET", "/api/invigilator/duties", student.token)).s === 403);
    ok("Exam Cell cannot scan (403)", (await call("POST", "/api/invigilator/attendance/scan", cell.token, { schedule_id: 1, qr_token: "x" })).s === 403);

    const rooms = await call("GET", "/api/exams/rooms", cell.token);
    const room = rooms.j.rooms.find(r => r.room_name === "Room 102") || rooms.j.rooms[0];

    let list = await call("GET", "/api/exams/schedules", cell.token);
    let sched = list.j.schedules.find(s => s.paper_id === PAPER);
    if (!sched) {
        const made = await call("POST", "/api/exams/schedule", cell.token,
            { paper_id: PAPER, exam_date: today, start_time: "00:00:00", end_time: "23:59:00", room: room.room_name });
        ok(`paper ${PAPER} is scheduled for today`, made.s === 201, JSON.stringify(made.j));
        list = await call("GET", "/api/exams/schedules", cell.token);
        sched = list.j.schedules.find(s => s.paper_id === PAPER);
    }
    if (!sched) { console.log("No schedule for paper " + PAPER + ". Is the paper Approved?"); process.exit(1); }

    const sid = sched.schedule_id;
    const examDay = new Date(sched.exam_date).toLocaleDateString("en-CA");
    if (examDay !== today) {
        console.log(`\nPaper ${PAPER} is already scheduled for ${examDay}, not today.`);
        console.log("Run again with another Approved paper that has no schedule yet:  node scripts/pack5Test.js <paper_id>");
        console.log(`\nResult so far: ${pass} passed, ${fail} failed`);
        process.exit(fail ? 1 : 0);
    }

    ok("room is allocated", (await call("PATCH", `/api/exams/schedules/${sid}/room`, cell.token, { room_id: room.room_id })).s === 200);
    const duty = await call("POST", `/api/exams/schedules/${sid}/invigilators`, cell.token, { invigilator_id: invig.user.user_id });
    ok("invigilator is assigned (or already was)", duty.s === 201 || duty.s === 409, JSON.stringify(duty.j));

    const courses = await call("GET", "/api/students/available-courses", student.token);
    const course = courses.j.courses.find(c => c.course_code === sched.course_code);
    const enrolled = await call("POST", "/api/students/enroll", student.token, { course_id: course.course_id });
    ok("student is enrolled", [200, 201, 409].includes(enrolled.s));
    await call("PUT", "/api/exams/fees", cell.token, { student_id: student.user.user_id, semester_id: sched.semester_id, status: "Paid" });
    const reg = await call("POST", "/api/students/exam-registrations", student.token, { schedule_id: sid });
    ok("student is registered for the exam (or already was)", [200, 201, 409].includes(reg.s), JSON.stringify(reg.j));

    const mine = await call("GET", "/api/students/exam-registrations", student.token);
    const myReg = mine.j.registrations.find(r => r.schedule_id === sid && r.status === "Registered");
    ok("the registration is active", !!myReg);
    const slip = await call("GET", `/api/students/roll-slip/${myReg.registration_id}`, student.token);
    const qr = slip.j.slip.qr_token;

    console.log("-- Invigilator: duties and scanning");
    const duties = await call("GET", "/api/invigilator/duties", invig.token);
    ok("the exam is on the invigilator's duty list", duties.s === 200 && duties.j.duties.some(d => d.schedule_id === sid));
    const students = await call("GET", `/api/invigilator/schedules/${sid}/students`, invig.token);
    ok("the student list shows the student without QR tokens", students.s === 200 && students.j.students.some(s => s.roll_number === myReg.roll_number) && !JSON.stringify(students.j).includes("qr_token"));

    ok("missing fields are refused (400)", (await call("POST", "/api/invigilator/attendance/scan", invig.token, { schedule_id: sid })).s === 400);
    ok("an unknown QR code is refused (404)", (await call("POST", "/api/invigilator/attendance/scan", invig.token, { schedule_id: sid, qr_token: "not-a-real-token" })).s === 404);

    const scan = await call("POST", "/api/invigilator/attendance/scan", invig.token, { schedule_id: sid, qr_token: qr });
    ok("a valid scan marks the student Present (or already marked)", scan.s === 201 || scan.s === 409, JSON.stringify(scan.j));
    const again = await call("POST", "/api/invigilator/attendance/scan", invig.token, { schedule_id: sid, qr_token: qr });
    ok("scanning the same student again is refused (409)", again.s === 409);

    const future = duties.j.duties.find(d => new Date(d.exam_date + "T00:00:00").toLocaleDateString("en-CA") > today);
    if (future) {
        const early = await call("POST", "/api/invigilator/attendance/scan", invig.token, { schedule_id: future.schedule_id, qr_token: qr });
        ok("scanning for a future exam is refused (409, not open yet)", early.s === 409 && /not open/.test(early.j.message), JSON.stringify(early.j));
    }
    ok("closing an exam that has not ended is refused (409)", (await call("POST", `/api/invigilator/schedules/${sid}/close`, invig.token)).s === 409);

    console.log("-- Report and verification");
    const report = await call("GET", `/api/invigilator/schedules/${sid}/report`, cell.token);
    ok("Exam Cell reads the attendance report", report.s === 200 && report.j.summary.present >= 1, JSON.stringify(report.j && report.j.summary));
    ok("a student cannot read the report (403)", (await call("GET", `/api/invigilator/schedules/${sid}/report`, student.token)).s === 403);
    const row = report.j.students.find(s => s.roll_number === myReg.roll_number);
    ok("the student is Present in the report", !!row && row.attendance === "Present");
    const check = await call("GET", `/api/invigilator/attendance/${row.attendance_id}/verify`, cell.token);
    ok("the attendance record verifies", check.s === 200 && check.j.verified === true, JSON.stringify(check.j));
    const overview = await call("GET", "/api/exams/overview", cell.token);
    ok("the overview counts the present student", overview.j.exams.find(e => e.schedule_id === sid).present >= 1);
    const after = await call("GET", "/api/ledger/verify", cell.token);
    ok("the ledger is still intact after the new attendance block", after.j.ledger.intact === true);

    console.log(`\nAttendance record id for the tamper demo: ${row.attendance_id}`);
    console.log(`Result: ${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
})();
