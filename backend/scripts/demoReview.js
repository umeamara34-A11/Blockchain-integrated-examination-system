// Live demo helper: the HOD approves or rejects a paper, then the paper is verified.
// The server must be running.
//   node scripts/demoReview.js 1 Approved
//   node scripts/demoReview.js 1 Rejected "reason of at least five characters"
const BASE = "http://localhost:5000";
const [id, status, comment] = process.argv.slice(2);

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

(async () => {
    if (!id || !["Approved", "Rejected"].includes(status)) {
        console.log('Use:  node scripts\\demoReview.js <paper number> Approved|Rejected ["reason"]');
        return;
    }
    const login = await call("POST", "/api/users/login", { email: "hod@test.com", password: "HOD@123" });
    if (!login.data.token) throw new Error("the HOD could not log in");
    const body = { status, password: "HOD@123" };
    if (comment) body.review_comment = comment;
    const review = await call("PATCH", "/api/papers/review/" + id, body, login.data.token);
    console.log("Review of paper " + id + ": HTTP " + review.status + "  " + (review.data.message || JSON.stringify(review.data)));

    const verify = await call("GET", "/api/papers/" + id + "/verify", null, login.data.token);
    console.log("\nVerification of paper " + id + ":  verified = " + verify.data.verified);
    Object.entries(verify.data.checks || {}).forEach(([k, v]) => console.log("    " + k + ": " + v));
})().catch((e) => { console.error("Stopped: " + e.message + " (is the server running?)"); process.exit(1); });
