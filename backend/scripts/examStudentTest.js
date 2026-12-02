// Live test of the Exam Cell and Student modules.
// It uses the test accounts and WRITES some test data (a room, a schedule, an enrollment, a registration).
// The server must be running and the paper must be Approved.
// Usage:  node scripts/examStudentTest.js [paper_id]      (default paper 6)
const BASE = "http://localhost:5000";
const PAPER = Number(process.argv[2] || 6);

let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "PASS  " : "FAIL  ") + name + (cond ? "" : "  " + extra)); };

async function call(method, path, token, body) {
    try {
        const r = await fetch(BASE + path, {
            method,
            headers: { ...(token ? { Authorization: "Bearer " + token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
            body: body ? JSON.stringify(body) : undefined,
        });
        let j = null; try { j = await r.json(); } catch {}
        return { s: r.status, j };
    } catch (e) { return { s: 0, j: null }; }
}

async function login(email, password) {
    const r = await call("POST", "/api/users/login", null, { email, password });
    return { token: r.j && r.j.token, user: r.j && r.j.user };
}

(async () => {
    if ((await call("GET", "/api/exams/rooms")).s === 0) {
        console.log("Server is not running on " + BASE + ". Start it with: npm run dev");
        process.exit(1);
    }

    console.log("-- Login");
    const cell = await login("examcell@test.com", "ExamCell@123");
    const student = await login("student@test.com", "Student@123");
    const invig = await login("invigilator@test.com", "Invigilator@123");
    ok("exam cell logs in", !!cell.token);
    ok("student logs in", !!student.token);
    ok("invigilator account exists (run seedExamData.js if this fails)", !!invig.token);
    if (!cell.token || !student.token || !invig.token) process.exit(1);

    console.log("-- Access control");
    ok("no token is refused (401)", (await call("GET", "/api/students/my-exams")).s === 401);
    ok("student cannot open Exam Cell routes (403)", (await call("GET", "/api/exams/rooms", student.token)).s === 403);
    ok("Exam Cell cannot use student routes (403)", (await call("POST", "/api/students/enroll", cell.token, { course_id: 1 })).s === 403);

    console.log("-- Exam Cell: room, schedule, invigilator");
    const rooms = await call("GET", "/api/exams/rooms", cell.token);
    ok("rooms list loads", rooms.s === 200 && Array.isArray(rooms.j.rooms));
    let room = rooms.j && rooms.j.rooms.find(r => r.room_name === "Room 101" && r.status === "Available");
    if (!room) {
        const made = await call("POST", "/api/exams/rooms", cell.token, { room_name: "Room 101", building: "Main", capacity: 30 });
        ok("room can be created", made.s === 201);
        room = { room_id: made.j && made.j.room_id };
    }
    const bad = await call("POST", "/api/exams/rooms", cell.token, { room_name: "Bad room", capacity: -5 });
    ok("a negative room capacity is refused", bad.s === 400);

    let schedules = await call("GET", "/api/exams/schedules", cell.token);
    ok("schedules list loads", schedules.s === 200);
    let sched = schedules.j && schedules.j.schedules && schedules.j.schedules.find(s => s.paper_id === PAPER);
    if (!sched) {
        const made = await call("POST", "/api/exams/schedule", cell.token,
            { paper_id: PAPER, exam_date: "2026-12-01", start_time: "09:00:00", end_time: "11:00:00", room: "Room 101" });
        ok(`paper ${PAPER} can be scheduled`, made.s === 201, JSON.stringify(made.j));
        schedules = await call("GET", "/api/exams/schedules", cell.token);
        sched = schedules.j.schedules.find(s => s.paper_id === PAPER);
    }
    if (!sched) { console.log("No schedule for paper " + PAPER + ". Is the paper Approved?"); process.exit(1); }
    const sid = sched.schedule_id;

    const assigned = await call("PATCH", `/api/exams/schedules/${sid}/room`, cell.token, { room_id: room.room_id });
    ok("room is allocated to the exam", assigned.s === 200, JSON.stringify(assigned.j));
    const noRoom = await call("PATCH", `/api/exams/schedules/${sid}/room`, cell.token, { room_id: 999999 });
    ok("an unknown room is refused (404)", noRoom.s === 404);

    const duty = await call("POST", `/api/exams/schedules/${sid}/invigilators`, cell.token, { invigilator_id: invig.user.user_id });
    ok("invigilator is assigned (or already was)", duty.s === 201 || duty.s === 409, JSON.stringify(duty.j));
    const dutyList = await call("GET", `/api/exams/schedules/${sid}/invigilators`, cell.token);
    ok("invigilator appears on the exam", dutyList.s === 200 && dutyList.j.invigilators.some(i => i.invigilator_id === invig.user.user_id));
    const notInvig = await call("POST", `/api/exams/schedules/${sid}/invigilators`, cell.token, { invigilator_id: student.user.user_id });
    ok("a student cannot be made an invigilator (404)", notInvig.s === 404);

    console.log("-- Student: enrollment");
    const courses = await call("GET", "/api/students/available-courses", student.token);
    ok("available courses load", courses.s === 200 && courses.j.courses.length > 0);
    const course = courses.j.courses.find(c => c.course_code === sched.course_code);
    ok(`the course ${sched.course_code} is available`, !!course);
    if (!course) process.exit(1);

    const enrolled = await call("POST", "/api/students/enroll", student.token, { course_id: course.course_id });
    ok("student enrolls (or already enrolled)", [200, 201, 409].includes(enrolled.s), JSON.stringify(enrolled.j));
    const mine = await call("GET", "/api/students/enrollments", student.token);
    const enrollment = mine.j && mine.j.enrollments.find(e => e.course_code === sched.course_code && e.status === "Enrolled");
    ok("enrollment is listed", !!enrollment);

    console.log("-- Student: fee rule and exam registration");
    const feeBad = await call("PUT", "/api/exams/fees", cell.token, { student_id: student.user.user_id, semester_id: sched.semester_id, status: "Maybe" });
    ok("an invalid fee status is refused", feeBad.s === 400);
    const unpaid = await call("PUT", "/api/exams/fees", cell.token, { student_id: student.user.user_id, semester_id: sched.semester_id, status: "Unpaid" });
    ok("fee is set to Unpaid", unpaid.s === 200, JSON.stringify(unpaid.j));
    const blocked = await call("POST", "/api/students/exam-registrations", student.token, { schedule_id: sid });
    ok("registration is refused when the fee is unpaid (403)", blocked.s === 403, JSON.stringify(blocked.j));
    const paid = await call("PUT", "/api/exams/fees", cell.token, { student_id: student.user.user_id, semester_id: sched.semester_id, status: "Paid" });
    ok("fee is set to Paid", paid.s === 200);

    const reg = await call("POST", "/api/students/exam-registrations", student.token, { schedule_id: sid });
    ok("student registers for the exam", reg.s === 201 || reg.s === 200, JSON.stringify(reg.j));
    if (!reg.j || !reg.j.registration_id) process.exit(1);
    const regId = reg.j.registration_id;
    ok("a roll number is created", /^[A-Z0-9]+-\d+-\d{3}$/.test(reg.j.roll_number || ""), reg.j.roll_number);
    const again = await call("POST", "/api/students/exam-registrations", student.token, { schedule_id: sid });
    ok("registering twice is refused (409)", again.s === 409);

    const exams = await call("GET", "/api/students/my-exams", student.token);
    ok("the exam shows in my exams with the roll number", exams.s === 200 && exams.j.exams.some(e => e.schedule_id === sid && e.roll_number === reg.j.roll_number));

    const slip = await call("GET", `/api/students/roll-slip/${regId}`, student.token);
    ok("roll number slip loads", slip.s === 200 && slip.j.slip.roll_number === reg.j.roll_number);
    ok("slip has a 48 character QR token", slip.s === 200 && /^[0-9a-f]{48}$/.test(slip.j.slip.qr_token));
    ok("slip shows the exam room and date", slip.s === 200 && !!slip.j.slip.room && /^\d{4}-\d{2}-\d{2}$/.test(slip.j.slip.exam_date));

    console.log("-- Exam Cell: roster, overview, notifications");
    const roster = await call("GET", `/api/exams/schedules/${sid}/roster`, cell.token);
    ok("roster lists the student", roster.s === 200 && roster.j.students.some(s => s.roll_number === reg.j.roll_number));
    ok("roster does not expose QR tokens", roster.s === 200 && !JSON.stringify(roster.j).includes("qr_token"));
    const overview = await call("GET", "/api/exams/overview", cell.token);
    const line = overview.j && overview.j.exams && overview.j.exams.find(e => e.schedule_id === sid);
    ok("overview shows registrations, invigilators and progress", !!line && line.registered >= 1 && line.invigilators >= 1 && !!line.progress, JSON.stringify(line));
    const notified = await call("POST", `/api/exams/schedules/${sid}/notify`, cell.token);
    ok("notifications are sent", notified.s === 200 && notified.j.students_notified >= 1 && notified.j.invigilators_notified >= 1, JSON.stringify(notified.j));
    const inbox = await call("GET", "/api/notifications", student.token);
    ok("the student receives the notification", inbox.s === 200 && inbox.j.data.some(n => n.title === "Exam schedule"));

    console.log("-- Student: drop and cancel rules");
    const dropBlocked = await call("PATCH", `/api/students/enrollments/${enrollment.enrollment_id}/drop`, student.token);
    ok("dropping the course is refused while registered (409)", dropBlocked.s === 409);
    const cancelled = await call("PATCH", `/api/students/exam-registrations/${regId}/cancel`, student.token);
    ok("registration can be cancelled", cancelled.s === 200, JSON.stringify(cancelled.j));
    ok("slip is gone after cancelling (404)", (await call("GET", `/api/students/roll-slip/${regId}`, student.token)).s === 404);
    ok("cancelling twice is refused (400)", (await call("PATCH", `/api/students/exam-registrations/${regId}/cancel`, student.token)).s === 400);

    console.log(`\nResult: ${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
})();
