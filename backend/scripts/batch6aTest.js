// Demo test for Batch 6, Part A: a status edited directly in the database is caught everywhere.
// Usage (server running):  node scripts/batch6aTest.js
// It submits ONE new Mid paper, plays the part of an insider who edits the database,
// and puts everything back in order. The paper ends up Rejected.
const fs = require("fs");
const path = require("path");
const db = require("../config/db");

const BASE = "http://localhost:5000";
const SAMPLE_PDF = path.join(__dirname, "sample_authentic.pdf");
let pass = 0, fail = 0;

const check = (name, cond, extra = "") => {
    cond ? pass++ : fail++;
    console.log((cond ? "PASS  " : "FAIL  ") + name + (cond ? "" : "  " + extra));
};

async function call(method, urlPath, body, token) {
    const res = await fetch(BASE + urlPath, {
        method,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
        body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    return { status: res.status, data };
}

const login = async (email, password) =>
    (await call("POST", "/api/users/login", { email, password })).data.token;

const questions = () => ([
    { no: 1, text: "Explain the main components of a web engineering process.", marks: 10, clos: ["CLO1"], bloom: "C2" },
    { no: 2, text: "Design a simple responsive page layout using HTML and CSS.", marks: 8, clos: ["CLO2"], bloom: "C3" },
    { no: 3, text: "Compare client side and server side validation techniques.", marks: 7, clos: ["CLO3"], bloom: "C4" }
]);

async function submitPaper(token, pdfBytes) {
    const fd = new FormData();
    fd.append("course_code", "ITC301");
    fd.append("course_name", "Web Engineering");
    fd.append("exam_type", "Mid");
    fd.append("total_marks", "25");
    fd.append("semester", "Fall 2026");
    fd.append("duration_min", "60");
    fd.append("questions", JSON.stringify(questions()));
    fd.append("paper", new Blob([pdfBytes], { type: "application/pdf" }), "batch6a.pdf");
    const res = await fetch(BASE + "/api/papers/submit", { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    return { status: res.status, data };
}

async function publicCheck(bytes) {
    const fd = new FormData();
    fd.append("document", new Blob([bytes], { type: "application/pdf" }), "paper.pdf");
    const res = await fetch(BASE + "/api/public/verify", { method: "POST", body: fd });
    return res.json();
}

const setStatus = (id, status) =>
    db.query("UPDATE faculty_exam_papers SET status = ? WHERE paper_id = ?", [status, id]);

(async () => {
    try {
        const faculty = await login("faculty@test.com", "Faculty@123");
        const hod = await login("hod@test.com", "HOD@123");
        const cell = await login("examcell@test.com", "ExamCell@123");
        check("Faculty, HOD and Exam Cell log in", !!(faculty && hod && cell));

        const pdf = Buffer.concat([fs.readFileSync(SAMPLE_PDF), Buffer.from("\n% batch6a run " + Date.now())]);
        let r = await submitPaper(faculty, pdf);
        check("A new paper is submitted (201)", r.status === 201 && !!r.data.paper_id, "status " + r.status + " " + JSON.stringify(r.data));
        const id = r.data.paper_id;
        if (!id) throw new Error("paper was not created, stopping");

        console.log("\n== An insider approves the paper in the database, no HOD involved ==");
        r = await call("GET", "/api/papers/" + id + "/verify", null, hod);
        check("Before the edit the paper verifies", r.status === 200 && r.data.verified === true);
        await setStatus(id, "Approved");
        r = await call("GET", "/api/papers/" + id + "/verify", null, hod);
        check("Verify now FAILS: no signed HOD decision exists",
            r.status === 200 && r.data.verified === false && r.data.checks.hod_signature_valid === false, JSON.stringify(r.data.checks));
        const pub1 = await publicCheck(pdf);
        check("Public portal says Tampered, not Authentic", pub1.result === "Tampered", JSON.stringify(pub1));
        r = await call("POST", "/api/exams/schedule", { paper_id: id, exam_date: "2027-01-15", start_time: "09:00:00", end_time: "11:00:00", room: "Room 101" }, cell);
        check("The Exam Cell cannot schedule it (409)", r.status === 409, "status " + r.status + " " + JSON.stringify(r.data));

        console.log("\n== Put it back and let the HOD reject it properly ==");
        await setStatus(id, "Pending");
        r = await call("PATCH", "/api/papers/review/" + id, { status: "Rejected", review_comment: "Batch6A test: rejected for the demo", password: "HOD@123" }, hod);
        check("The HOD rejects it (200)", r.status === 200, "status " + r.status + " " + JSON.stringify(r.data));
        r = await call("GET", "/api/papers/" + id + "/verify", null, hod);
        check("A properly rejected paper verifies", r.status === 200 && r.data.verified === true, JSON.stringify(r.data.checks));

        console.log("\n== An insider flips the Rejected paper to Approved ==");
        await setStatus(id, "Approved");
        r = await call("GET", "/api/papers/" + id + "/verify", null, hod);
        check("Verify FAILS: the signed decision says Rejected",
            r.status === 200 && r.data.verified === false && r.data.checks.status_matches_signed_decision === false, JSON.stringify(r.data.checks));
        const pub2 = await publicCheck(pdf);
        check("Public portal says Tampered again", pub2.result === "Tampered", JSON.stringify(pub2));
        await setStatus(id, "Rejected");
        r = await call("GET", "/api/papers/" + id + "/verify", null, hod);
        check("After the status is restored it verifies again", r.status === 200 && r.data.verified === true);

        console.log("\n== A genuine approved paper still works ==");
        const dl = await fetch(BASE + "/api/papers/6/download", { headers: { Authorization: "Bearer " + hod } });
        const real = Buffer.from(await dl.arrayBuffer());
        check("HOD can still open the genuine paper 6", dl.status === 200 && real.subarray(0, 4).toString() === "%PDF", "status " + dl.status);
        const pub3 = await publicCheck(real);
        check("Public portal still says Authentic for paper 6", pub3.result === "Authentic", JSON.stringify(pub3));
    } catch (error) {
        fail++;
        console.log("TEST STOPPED: " + error.message + " (is the server running?)");
    }
    try { await db.end(); } catch (e) { /* ignore */ }
    console.log("\n" + pass + " passed, " + fail + " failed");
    process.exit(fail === 0 ? 0 : 1);
})();
