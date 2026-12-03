// Starts the real app on a random port. Skipped when the database or demo accounts are missing.
const test = require("node:test");
const assert = require("node:assert");
require("dotenv").config();

let server, base, db, ready = false, studentToken;

test.before(async () => {
    try {
        db = require("../config/db");
        await db.query("SELECT 1");
        const app = require("../server");
        await new Promise((r) => { server = app.listen(0, r); });
        base = "http://127.0.0.1:" + server.address().port;
        ready = true;
        const res = await fetch(base + "/api/users/login", {
            method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: "student@numl.edu.pk", password: "Demo@1234" })
        });
        if (res.ok) studentToken = (await res.json()).token;
    } catch (e) { ready = false; }
});
test.after(async () => {
    if (server) server.close();
    try { await db.end(); } catch (e) { /* ignore */ }
});

const skip = (t) => { if (!ready) { t.skip("database not reachable"); return true; } return false; };

test("GET /api/health reports ok", async (t) => {
    if (skip(t)) return;
    const r = await fetch(base + "/api/health");
    assert.strictEqual(r.status, 200);
    const b = await r.json();
    assert.strictEqual(b.status, "ok");
    assert.ok("uptime_seconds" in b && b.version);
});
test("unknown route gives JSON 404", async (t) => {
    if (skip(t)) return;
    const r = await fetch(base + "/api/nope");
    assert.strictEqual(r.status, 404);
    assert.ok((await r.json()).message);
});
test("wrong password is rejected", async (t) => {
    if (skip(t)) return;
    const r = await fetch(base + "/api/users/login", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "nobody-test@numl.edu.pk", password: "wrong-password" })
    });
    assert.ok([400, 401, 403].includes(r.status));
});
test("protected route needs a token", async (t) => {
    if (skip(t)) return;
    const r = await fetch(base + "/api/admin/users");
    assert.strictEqual(r.status, 401);
});
test("student is forbidden from /api/admin/users", async (t) => {
    if (skip(t)) return;
    if (!studentToken) return t.skip("demo student account not seeded (npm run db:setup -- --demo)");
    const r = await fetch(base + "/api/admin/users", { headers: { authorization: "Bearer " + studentToken } });
    assert.strictEqual(r.status, 403);
});
