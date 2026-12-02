// Checks the Batch 4 rules against the RUNNING server.  node scripts\batch4Test.js
const fs = require("fs");
const path = require("path");

const BASE = "http://localhost:5000";
const SAMPLE_PDF = path.join(__dirname, "sample_authentic.pdf");
let passed = 0, failed = 0, skipped = 0;
const check = (name, ok, extra) => {
    if (ok) { passed++; console.log("  PASS  " + name); }
    else { failed++; console.log("  FAIL  " + name + (extra ? "  -> " + extra : "")); }
};
const skip = (name, why) => { skipped++; console.log("  SKIP  " + name + "  (" + why + ")"); };

async function call(method, url, body, token) {
    const headers = {};
    if (token) headers.Authorization = "Bearer " + token;
    if (body) headers["Content-Type"] = "application/json";
    const r = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    let data = null; try { data = await r.json(); } catch (e) { /* not json */ }
    return { status: r.status, data };
}
async function login(email, password) {
    const r = await call("POST", "/api/users/login", { email, password });
    return r.status === 200 ? r.data.token : null;
}

(async () => {
    const admin = await login("admin@test.com", "Admin@123");
    const faculty = await login("faculty@test.com", "Faculty@123");
    const hod = await login("hod@test.com", "HOD@123");
    const student = await login("student@test.com", "Student@123");
    check("Logins work", !!(admin && faculty && hod));
    if (!(admin && faculty && hod)) process.exit(1);

    console.log("\n== Course assignments ==");
    let r = await call("POST", "/api/assignments", { course_id: "abc" }, admin);
    check("Bad assignment data is refused", r.status === 400, "status " + r.status);
    r = await call("GET", "/api/assignments", null, student);
    if (student) check("Student cannot use assignments", r.status === 403, "status " + r.status);
    r = await call("GET", "/api/assignments", null, hod);
    check("HOD can list assignments", r.status === 200, "status " + r.status);

    const mine = await call("GET", "/api/assignments/mine", null, faculty);
    check("Faculty can see their own courses", mine.status === 200, "status " + mine.status);
    const myList = (mine.data && mine.data.data) || [];

    if (myList.length === 0) {
        skip("Assign, duplicate and remove", "faculty has no assignments; run the SQL step first");
    } else {
        const semesterId = myList[0].semester_id;
        const facultyId = myList[0].faculty_id;
        const all = await call("GET", "/api/curriculum/courses", null, faculty);
        const courses = (all.data && all.data.data) || [];
        const assignedIds = myList.map((a) => a.course_id);
        const free = courses.find((c) => !assignedIds.includes(c.course_id));

        if (!free) {
            skip("Assign, duplicate and remove", "no unassigned course found");
        } else {
            r = await call("POST", "/api/assignments", { course_id: free.course_id, faculty_id: facultyId, semester_id: semesterId }, hod);
            check("HOD assigns a course", r.status === 201, "status " + r.status);
            const newId = r.data && r.data.assignment_id;
            r = await call("POST", "/api/assignments", { course_id: free.course_id, faculty_id: facultyId, semester_id: semesterId }, hod);
            check("Same assignment twice is refused", r.status === 409, "status " + r.status);
            if (newId) {
                r = await call("DELETE", "/api/assignments/" + newId, null, hod);
                check("HOD removes the assignment", r.status === 200, "status " + r.status);
            }

            // faculty submits for a course that is NOT assigned
            if (fs.existsSync(SAMPLE_PDF)) {
                const fd = new FormData();
                fd.append("course_id", String(free.course_id));
                fd.append("course_code", free.course_code);
                fd.append("course_name", free.course_name);
                fd.append("semester_id", String(semesterId));
                fd.append("exam_type", "Quiz");
                fd.append("total_marks", "10");
                fd.append("paper", new Blob([fs.readFileSync(SAMPLE_PDF)], { type: "application/pdf" }), "sample.pdf");
                const up = await fetch(BASE + "/api/papers/submit", {
                    method: "POST", headers: { Authorization: "Bearer " + faculty }, body: fd });
                check("Faculty cannot submit for a course not assigned to them", up.status === 403, "status " + up.status);
            }
        }
    }

    console.log("\n== Review rules ==");
    r = await call("PATCH", "/api/papers/review/999999", { status: "Rejected" }, hod);
    check("A rejection without a reason is refused", r.status === 400, "status " + r.status);
    r = await call("PATCH", "/api/papers/review/999999", { status: "Rejected", review_comment: "no" }, hod);
    check("A one-word reason is refused too", r.status === 400, "status " + r.status);

    console.log("\n" + passed + " passed, " + failed + " failed, " + skipped + " skipped");
    process.exit(failed === 0 ? 0 : 1);
})().catch((e) => { console.error("Test crashed:", e.message); process.exit(1); });