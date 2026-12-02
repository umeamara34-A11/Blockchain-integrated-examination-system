// Demo test for Batch 6 (papers): limits, Bloom check, departments, notifications, public portal, release window.
// Usage (server running):  node scripts/batch6Test.js
// It submits ONE new Mid paper for ITC301 and rejects it, and uses one temporary HOD (deactivated at the end).
const fs = require("fs");
const path = require("path");
const { validatePaper } = require("../utils/paperValidator");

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

const goodQuestions = () => ([
    { no: 1, text: "Explain the main components of a web engineering process.", marks: 10, clos: ["CLO1"], bloom: "C2" },
    { no: 2, text: "Design a simple responsive page layout using HTML and CSS.", marks: 8, clos: ["CLO2"], bloom: "C3" },
    { no: 3, text: "Compare client side and server side validation techniques.", marks: 7, clos: ["CLO3"], bloom: "C4" }
]);

async function submitPaper(token, questions, pdfBytes) {
    const fd = new FormData();
    fd.append("course_code", "ITC301");
    fd.append("course_name", "Web Engineering");
    fd.append("exam_type", "Mid");
    fd.append("total_marks", "25");
    fd.append("semester", "Fall 2026");
    fd.append("duration_min", "60");
    fd.append("questions", JSON.stringify(questions));
    fd.append("paper", new Blob([pdfBytes], { type: "application/pdf" }), "batch6.pdf");
    const res = await fetch(BASE + "/api/papers/submit", { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    return { status: res.status, data };
}

(async () => {
    try {
        console.log("== Limits and Bloom check (no server needed) ==");
        const clos = [{ clo_code: "CLO1" }, { clo_code: "CLO2" }, { clo_code: "CLO3" }];
        const paper = (qs, extra = {}) => validatePaper({ total_marks: 25, duration_min: 60, questions: qs, ...extra }, clos);
        check("A good paper passes", paper(goodQuestions()).length === 0);
        const badBloom = goodQuestions(); badBloom[0].bloom = "X9";
        check("A wrong Bloom level is refused", paper(badBloom).some(e => e.includes("Bloom")));
        const bigMarks = goodQuestions(); bigMarks[0].marks = 101;
        check("Marks above 100 are refused", paper(bigMarks).some(e => e.includes("1 to 100")));
        const longText = goodQuestions(); longText[0].text = "x".repeat(1001);
        check("A question over 1000 characters is refused", paper(longText).some(e => e.includes("1000")));
        check("More than 30 questions is refused", paper(Array.from({ length: 31 }, (_, i) => ({ no: i + 1, text: "Question number " + (i + 1) + " about the course", marks: 1, clos: ["CLO1"] }))).some(e => e.includes("at most 30")));
        check("A 400 minute exam is refused", paper(goodQuestions(), { duration_min: 400 }).some(e => e.includes("300")));

        console.log("\n== Logins ==");
        const admin = await login("admin@test.com", "Admin@123");
        const faculty = await login("faculty@test.com", "Faculty@123");
        const hod = await login("hod@test.com", "HOD@123");
        const cell = await login("examcell@test.com", "ExamCell@123");
        check("Admin, faculty, HOD and Exam Cell log in", !!(admin && faculty && hod && cell));

        console.log("\n== Submit a paper ==");
        const badSubmit = goodQuestions(); badSubmit[1].bloom = "Z1";
        const pdf = Buffer.concat([fs.readFileSync(SAMPLE_PDF), Buffer.from("\n% batch6 run " + Date.now())]);
        let r = await submitPaper(faculty, badSubmit, pdf);
        check("Server refuses a paper with a wrong Bloom level (400)", r.status >= 400 && r.status < 500, "status " + r.status);
        r = await submitPaper(faculty, goodQuestions(), pdf);
        check("A valid paper is accepted (201)", r.status === 201 && !!r.data.paper_id, "status " + r.status + " " + JSON.stringify(r.data));
        check("Submit reply does not show the server path", r.data.file_path === undefined);
        const paperId = r.data.paper_id;
        if (!paperId) throw new Error("paper was not created, stopping");

        console.log("\n== File paths are hidden ==");
        r = await call("GET", "/api/papers/my-papers", null, faculty);
        check("Faculty list has no file_path", r.status === 200 && r.data.papers.every(p => p.file_path === undefined));
        r = await call("GET", "/api/papers/pending", null, hod);
        check("HOD pending list has no file_path", r.status === 200 && r.data.papers.every(p => p.file_path === undefined));
        check("HOD (own department) sees the new paper", r.data.papers.some(p => p.paper_id === paperId));
        r = await call("GET", "/api/papers/approved", null, cell);
        check("Exam Cell list has no file_path", r.status === 200 && r.data.papers.every(p => p.file_path === undefined));

        console.log("\n== Department rules ==");
        r = await call("POST", "/api/admin/users",
            { full_name: "HOD No Department", email: "nodept" + Date.now() + "@example.com", password: "Hod2Pass123", role_id: 3 }, admin);
        check("A HOD without a department cannot be created (400)", r.status === 400, "status " + r.status);
        const email2 = "hod2_" + Date.now() + "@example.com";
        r = await call("POST", "/api/admin/users",
            { full_name: "HOD Other Dept", email: email2, password: "Hod2Pass123", role_id: 3, department_id: 2 }, admin);
        check("A HOD in another department is created", r.status === 201 && !!r.data.user_id, "status " + r.status);
        const hod2Id = r.data.user_id;
        await call("PATCH", "/api/admin/users/" + hod2Id + "/status", { status: "Active" }, admin);
        const hod2 = await login(email2, "Hod2Pass123");
        check("The other-department HOD logs in", !!hod2);
        r = await call("GET", "/api/papers/" + paperId + "/verify", null, hod2);
        check("Other-department HOD cannot verify the paper (403)", r.status === 403, "status " + r.status);
        r = await call("GET", "/api/papers/pending", null, hod2);
        check("Other-department HOD does not see it in pending", r.status === 200 && !r.data.papers.some(p => p.paper_id === paperId));
        r = await call("GET", "/api/papers/" + paperId + "/verify", null, hod);
        check("Own-department HOD can verify the paper", r.status === 200 && r.data.verified === true, "status " + r.status);

        console.log("\n== Review: notification, comment, public portal ==");
        r = await call("PATCH", "/api/papers/review/" + paperId, { status: "Rejected", review_comment: "Batch6 test: please add more detail", password: "HOD@123" }, hod);
        check("HOD rejects the paper with a comment", r.status === 200, "status " + r.status + " " + JSON.stringify(r.data));
        r = await call("GET", "/api/papers/my-papers", null, faculty);
        const mine = (r.data.papers || []).find(p => p.paper_id === paperId);
        check("Faculty sees the status and the HOD comment", !!mine && mine.status === "Rejected" && String(mine.review_comment).includes("Batch6 test"), JSON.stringify(mine));
        r = await call("GET", "/api/notifications", null, faculty);
        check("Faculty got a notification about the decision", r.status === 200 && r.data.data.some(n => n.title.includes("paper #" + paperId)));
        const fd = new FormData();
        fd.append("document", new Blob([pdf], { type: "application/pdf" }), "paper.pdf");
        const pub = await fetch(BASE + "/api/public/verify", { method: "POST", body: fd });
        const pubData = await pub.json();
        check("Public portal: a rejected paper is NOT Authentic", pubData.result === "Not Approved" && pubData.paper_status === "Rejected", JSON.stringify(pubData));

        console.log("\n== Exam Cell release window ==");
        r = await call("GET", "/api/papers/6/download", null, cell);
        check("Exam Cell cannot download an approved paper outside its release window (403)", r.status === 403, "status " + r.status + " (this is expected to be 200 only on exam day, 2 hours before the start)");

        await call("PATCH", "/api/admin/users/" + hod2Id + "/status", { status: "Inactive" }, admin);
    } catch (error) {
        fail++;
        console.log("TEST STOPPED: " + error.message + " (is the server running?)");
    }
    console.log("\n" + pass + " passed, " + fail + " failed");
    process.exit(fail === 0 ? 0 : 1);
})();
