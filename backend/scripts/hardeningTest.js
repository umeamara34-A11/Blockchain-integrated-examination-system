// Checks the hardening changes against the RUNNING server.
// Run (server must be running in another window):  node scripts\hardeningTest.js
// Needs Node 18+ (same as your other test scripts).
const fs = require("fs");
const path = require("path");

const BASE = "http://localhost:5000";
const UPLOADS = path.join(__dirname, "..", "uploads");
const SAMPLE_PDF = path.join(__dirname, "sample_authentic.pdf");

let passed = 0, failed = 0, skipped = 0;
const check = (name, condition, extra) => {
    if (condition) { passed++; console.log("  PASS  " + name); }
    else { failed++; console.log("  FAIL  " + name + (extra ? "  -> " + extra : "")); }
};
const skip = (name, why) => { skipped++; console.log("  SKIP  " + name + "  (" + why + ")"); };

async function call(method, url, body, token, raw) {
    const headers = {};
    if (token) headers.Authorization = "Bearer " + token;
    let payload;
    if (raw !== undefined) { payload = raw; headers["Content-Type"] = "application/json"; }
    else if (body !== undefined && body !== null) { payload = JSON.stringify(body); headers["Content-Type"] = "application/json"; }
    const r = await fetch(BASE + url, { method, headers, body: payload });
    const type = r.headers.get("content-type") || "";
    let data = null;
    if (type.includes("json")) { try { data = await r.json(); } catch (e) { data = null; } }
    else { await r.arrayBuffer(); }
    return { status: r.status, data, type, headers: r.headers };
}

async function login(email, password) {
    const r = await call("POST", "/api/users/login", { email, password });
    return r.status === 200 ? r.data.token : null;
}

const uploadCount = () => (fs.existsSync(UPLOADS) ? fs.readdirSync(UPLOADS).length : 0);

(async () => {
    console.log("\n== Server basics ==");
    const health = await call("GET", "/health");
    check("/health says database connected", health.status === 200 && health.data && health.data.database === "connected");
    if (health.status !== 200) { console.log("Server not reachable. Start it first (npm run dev)."); process.exit(1); }

    const unknown = await call("GET", "/api/this-does-not-exist");
    check("Unknown route gives JSON 404 (not an HTML page)", unknown.status === 404 && unknown.type.includes("json"));

    const badJson = await call("POST", "/api/users/login", undefined, null, "{this is not json");
    check("Broken JSON gives JSON 400 (no stack trace)", badJson.status === 400 && badJson.type.includes("json"), "status " + badJson.status);

    check("X-Powered-By header is hidden", !health.headers.get("x-powered-by"));
    check("Security headers are present", !!health.headers.get("x-content-type-options"));

    console.log("\n== Sign-up and login rules ==");
    const stamp = Date.now();
    const email = "hardening" + stamp + "@example.com";
    let r = await call("POST", "/api/users/register", { full_name: "Hardening Test", email, password: "abc123" });
    check("Short password rejected at sign-up", r.status === 400, "status " + r.status);
    r = await call("POST", "/api/users/register", { full_name: "Hardening Test", email, password: "abcdefghij" });
    check("Password without a number rejected", r.status === 400, "status " + r.status);
    r = await call("POST", "/api/users/register", { full_name: "Hardening Test", email: "not-an-email", password: "Strong123" });
    check("Invalid email rejected", r.status === 400, "status " + r.status);
    r = await call("POST", "/api/users/register", { full_name: "Hardening Test", email, password: "Strong123", role_id: 1 });
    check("Good sign-up works", r.status === 201, "status " + r.status);
    const newUserId = r.data && r.data.user_id;

    const wrong = await call("POST", "/api/users/login", { email, password: "WrongPass999" });
    const nobody = await call("POST", "/api/users/login", { email: "nobody" + stamp + "@example.com", password: "WrongPass999" });
    check("Wrong password -> 401", wrong.status === 401);
    check("Unknown email gives the same reply as a wrong password",
        nobody.status === 401 && nobody.data.message === wrong.data.message);

    // New sign-ups wait for admin approval (SIGNUP_MODE=approval)
    const pendingLogin = await call("POST", "/api/users/login", { email, password: "Strong123" });
    check("New sign-up cannot log in until approved (403)", pendingLogin.status === 403, "status " + pendingLogin.status);
    const approver = await login("admin@test.com", "Admin@123");
    await call("PATCH", "/api/admin/users/" + newUserId + "/status", { status: "Active" }, approver);
    const studentToken = await login(email, "Strong123");
    check("New student can log in after approval", !!studentToken);

    console.log("\n== Deactivated users lose access at once ==");
    const adminToken = await login("admin@test.com", "Admin@123");
    check("Admin login works", !!adminToken);
    if (adminToken && studentToken && newUserId) {
        const before = await call("GET", "/api/users/profile", null, studentToken);
        check("Student token works while account is active", before.status === 200);

        r = await call("PATCH", "/api/admin/users/" + newUserId + "/status", { status: "Inactive" }, adminToken);
        check("Admin deactivates the student", r.status === 200, "status " + r.status);

        const during = await call("GET", "/api/users/profile", null, studentToken);
        check("OLD token stops working right after deactivation", during.status === 403, "status " + during.status);
        const relogin = await call("POST", "/api/users/login", { email, password: "Strong123" });
        check("Deactivated student cannot log in", relogin.status === 403, "status " + relogin.status);

        r = await call("PATCH", "/api/admin/users/" + newUserId + "/status", { status: "Active" }, adminToken);
        const after = await call("GET", "/api/users/profile", null, studentToken);
        check("Access returns after re-activation", after.status === 200, "status " + after.status);

        r = await call("POST", "/api/admin/users", { full_name: "X", email: "weak" + stamp + "@example.com", password: "12345678", role_id: 5 }, adminToken);
        check("Admin cannot create a user with a weak password", r.status === 400, "status " + r.status);
    }

    console.log("\n== Upload safety ==");
    const facultyToken = await login("faculty@test.com", "Faculty@123");
    check("Faculty login works", !!facultyToken);
    if (facultyToken) {
        let before = uploadCount();
        const fd = new FormData();
        fd.append("course_code", "X");
        fd.append("paper", new Blob(["this is plain text, not a pdf"], { type: "application/pdf" }), "fake.pdf");
        let up = await fetch(BASE + "/api/papers/submit", { method: "POST", headers: { Authorization: "Bearer " + facultyToken }, body: fd });
        check("File that only CLAIMS to be a PDF is rejected", up.status === 400, "status " + up.status);
        await new Promise((res) => setTimeout(res, 300));
        check("...and nothing is left in uploads", uploadCount() === before);

        if (fs.existsSync(SAMPLE_PDF)) {
            before = uploadCount();
            const fd2 = new FormData();
            fd2.append("course_code", "ITC101");           // other required fields missing on purpose
            fd2.append("paper", new Blob([fs.readFileSync(SAMPLE_PDF)], { type: "application/pdf" }), "sample.pdf");
            up = await fetch(BASE + "/api/papers/submit", { method: "POST", headers: { Authorization: "Bearer " + facultyToken }, body: fd2 });
            check("Incomplete submission is refused", up.status === 400, "status " + up.status);
            await new Promise((res) => setTimeout(res, 300));
            check("...and its PDF is deleted from uploads", uploadCount() === before, before + " -> " + uploadCount());
        } else {
            skip("Incomplete submission cleanup", "scripts\\sample_authentic.pdf not found");
        }
    }

    console.log("\n== Exam paper confidentiality ==");
    let paperId = null, pendingId = null;
    if (facultyToken) {
        const mine = await call("GET", "/api/papers/my-papers", null, facultyToken);
        const list = (mine.data && mine.data.papers) || [];
        if (list.length > 0) paperId = list[0].paper_id;
        const pend = list.find((p) => p.status === "Pending");
        if (pend) pendingId = pend.paper_id;
    }
    if (paperId && adminToken) {
        r = await call("GET", "/api/papers/" + paperId + "/download", null, adminToken);
        check("Admin can NOT download exam papers", r.status === 403, "status " + r.status);
    } else skip("Admin download blocked", "no paper found for faculty@test.com");
    if (paperId && facultyToken) {
        r = await call("GET", "/api/papers/" + paperId + "/download", null, facultyToken);
        check("Faculty can still download their own paper", r.status === 200 && r.type.includes("pdf"), "status " + r.status);
    }
    const cellToken = await login("examcell@test.com", "ExamCell@123");
    if (pendingId && cellToken) {
        r = await call("GET", "/api/papers/" + pendingId + "/download", null, cellToken);
        check("Exam Cell can NOT open a paper that is still Pending", r.status === 403, "status " + r.status);
    } else skip("Exam Cell blocked from Pending paper", "no Pending paper for faculty@test.com");

    console.log("\n== Audit trail ==");
    if (adminToken) {
        r = await call("GET", "/api/audit-logs?action=LOGIN_FAILED&limit=5", null, adminToken);
        check("Failed logins are written to the audit log", r.status === 200 && r.data.logs && r.data.logs.length > 0, "status " + r.status);
        r = await call("GET", "/api/audit-logs?action=USER_STATUS_CHANGED&limit=5", null, adminToken);
        check("Admin actions are written to the audit log", r.status === 200 && r.data.logs && r.data.logs.length > 0);
        r = await call("GET", "/api/ledger/verify", null, adminToken);
        check("Ledger AND audit chain are still intact", r.status === 200 && r.data.verified === true, JSON.stringify(r.data && r.data.audit_trail));
    }

    console.log("\n" + passed + " passed, " + failed + " failed, " + skipped + " skipped");
    process.exit(failed === 0 ? 0 : 1);
})().catch((e) => { console.error("Test crashed:", e.message); process.exit(1); });