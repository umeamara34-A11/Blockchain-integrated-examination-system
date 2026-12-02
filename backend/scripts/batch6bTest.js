// Demo test for Batch 6, Part B: a HOD must retype their password to approve or reject.
// Usage (server running):  node scripts/batch6bTest.js
// It uses ONE temporary HOD (deactivated at the end) and ONE new paper (ends up Rejected).
const fs = require("fs");
const path = require("path");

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

async function submitPaper(token, pdfBytes) {
    const questions = [
        { no: 1, text: "Explain the main components of a web engineering process.", marks: 10, clos: ["CLO1"], bloom: "C2" },
        { no: 2, text: "Design a simple responsive page layout using HTML and CSS.", marks: 8, clos: ["CLO2"], bloom: "C3" },
        { no: 3, text: "Compare client side and server side validation techniques.", marks: 7, clos: ["CLO3"], bloom: "C4" }
    ];
    const fd = new FormData();
    fd.append("course_code", "ITC301");
    fd.append("course_name", "Web Engineering");
    fd.append("exam_type", "Mid");
    fd.append("total_marks", "25");
    fd.append("semester", "Fall 2026");
    fd.append("duration_min", "60");
    fd.append("questions", JSON.stringify(questions));
    fd.append("paper", new Blob([pdfBytes], { type: "application/pdf" }), "batch6b.pdf");
    const res = await fetch(BASE + "/api/papers/submit", { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    return { status: res.status, data };
}

(async () => {
    let hodId = null, admin = null;
    try {
        admin = await login("admin@test.com", "Admin@123");
        const faculty = await login("faculty@test.com", "Faculty@123");
        check("Admin and faculty log in", !!(admin && faculty));

        const email = "hod3_" + Date.now() + "@example.com";
        let r = await call("POST", "/api/admin/users",
            { full_name: "HOD Password Test", email, password: "Hod3Pass123", role_id: 3, department_id: 1 }, admin);
        check("A temporary HOD (same department) is created", r.status === 201 && !!r.data.user_id, "status " + r.status);
        hodId = r.data.user_id;
        await call("PATCH", "/api/admin/users/" + hodId + "/status", { status: "Active" }, admin);
        const hod = await login(email, "Hod3Pass123");
        check("The temporary HOD logs in", !!hod);

        const pdf = Buffer.concat([fs.readFileSync(SAMPLE_PDF), Buffer.from("\n% batch6b run " + Date.now())]);
        r = await submitPaper(faculty, pdf);
        check("A new paper is submitted (201)", r.status === 201 && !!r.data.paper_id, "status " + r.status + " " + JSON.stringify(r.data));
        const id = r.data.paper_id;
        if (!id) throw new Error("paper was not created, stopping");
        const decision = { status: "Rejected", review_comment: "Batch6B test: rejected for the demo" };

        console.log("\n== The password is required ==");
        r = await call("PATCH", "/api/papers/review/" + id, decision, hod);
        check("No password: refused (400)", r.status === 400, "status " + r.status);
        r = await call("PATCH", "/api/papers/review/" + id, { ...decision, password: "WrongPass1" }, hod);
        check("Wrong password: refused (403)", r.status === 403, "status " + r.status);
        r = await call("GET", "/api/papers/my-papers", null, faculty);
        const mine = (r.data.papers || []).find(p => p.paper_id === id);
        check("The paper is still Pending after the refused attempts", !!mine && mine.status === "Pending", JSON.stringify(mine));

        console.log("\n== Five wrong passwords lock the account ==");
        for (let i = 2; i <= 5; i++) {
            r = await call("PATCH", "/api/papers/review/" + id, { ...decision, password: "WrongPass" + i }, hod);
        }
        r = await call("PATCH", "/api/papers/review/" + id, { ...decision, password: "Hod3Pass123" }, hod);
        check("Even the right password is refused while locked (403)", r.status === 403, "status " + r.status);
        r = await call("POST", "/api/users/login", { email, password: "Hod3Pass123" });
        check("Logging in is refused too (423)", r.status === 423, "status " + r.status);

        console.log("\n== Admin reset clears the lock, then the right password works ==");
        r = await call("PATCH", "/api/admin/users/" + hodId + "/password", { new_password: "Hod3Pass456" }, admin);
        check("Admin resets the password (200)", r.status === 200, "status " + r.status);
        const hodAgain = await login(email, "Hod3Pass456");
        check("The HOD logs in again", !!hodAgain);
        r = await call("PATCH", "/api/papers/review/" + id, { ...decision, password: "Hod3Pass456" }, hodAgain);
        check("Right password: the decision is accepted (200)", r.status === 200, "status " + r.status + " " + JSON.stringify(r.data));
        r = await call("GET", "/api/papers/my-papers", null, faculty);
        const after = (r.data.papers || []).find(p => p.paper_id === id);
        check("The paper is now Rejected", !!after && after.status === "Rejected", JSON.stringify(after));
    } catch (error) {
        fail++;
        console.log("TEST STOPPED: " + error.message + " (is the server running?)");
    }
    if (hodId && admin) await call("PATCH", "/api/admin/users/" + hodId + "/status", { status: "Inactive" }, admin);
    console.log("\n" + pass + " passed, " + fail + " failed");
    process.exit(fail === 0 ? 0 : 1);
})();
