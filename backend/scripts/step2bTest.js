// Tests the Admin changes. Start the server first, then run:  node scripts/step2bTest.js
const BASE = "http://localhost:5000";

async function call(method, path, token, body) {
    const res = await fetch(BASE + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    return { status: res.status, data };
}

function check(title, ok, extra) {
    console.log((ok ? "PASS " : "FAIL ") + title + (extra ? "  -> " + extra : ""));
}

(async () => {
    const login = await call("POST", "/api/users/login", null,
        { email: "admin@test.com", password: "Admin@123" });
    check("Admin login", login.status === 200, "HTTP " + login.status + " " + (login.status !== 200 ? JSON.stringify(login.data) : ""));
    if (!login.data.token) return console.log("Cannot continue without a token.");
    const t = login.data.token;

    const deps = await call("GET", "/api/admin/departments", t);
    const list = deps.data.departments || [];
    if (deps.status !== 200) console.log("     Server replied HTTP " + deps.status + ": " + JSON.stringify(deps.data));
    check("Departments list", deps.status === 200 && list.length > 0,
        list.map(d => d.department_id + "=" + d.department_name + " (active " + d.active_users + ")").join(", "));

    const se = list.find(d => /software/i.test(d.department_name));
    const it = list.find(d => /information/i.test(d.department_name));
    check("Found SE and IT departments", !!(se && it), "SE id " + (se && se.department_id) + ", IT id " + (it && it.department_id));
    if (!se || !it) return;

    const inactive = await call("GET", "/api/admin/users?status=Inactive", t);
    check("Inactive users filter", inactive.status === 200, "count " + inactive.data.count);

    const itStudents = await call("GET", "/api/admin/users?role_id=5&department_id=" + it.department_id, t);
    check("IT students filter", itStudents.status === 200, "count " + itStudents.data.count);

    const search = await call("GET", "/api/admin/users?search=hod", t);
    check("Search filter", search.status === 200, "count " + search.data.count);

    const email = "se.faculty." + Date.now() + "@test.com";
    const created = await call("POST", "/api/admin/users", t, {
        full_name: "SE Teacher", email, password: "Faculty@1234",
        role_id: 2, department_id: se.department_id
    });
    check("Create SE faculty", created.status === 201, "user_id " + created.data.user_id + (created.status !== 201 ? " " + JSON.stringify(created.data) : ""));

    const noDept = await call("POST", "/api/admin/users", t, {
        full_name: "No Dept", email: "nd" + Date.now() + "@test.com",
        password: "Faculty@1234", role_id: 2
    });
    check("Faculty without department is rejected", noDept.status === 400, "HTTP " + noDept.status);

    if (created.data.user_id) {
        const id = created.data.user_id;
        const off = await call("PATCH", "/api/admin/users/" + id + "/status", t, { status: "Inactive" });
        check("Deactivate the new user", off.status === 200);
        const blocked = await call("POST", "/api/users/login", null, { email, password: "Faculty@1234" });
        check("Deactivated user cannot log in", blocked.status === 403, "HTTP " + blocked.status);
        const listed = await call("GET", "/api/admin/users?status=Inactive&department_id=" + se.department_id, t);
        check("User appears in the Inactive list", (listed.data.users || []).some(u => u.user_id === id));
        const on = await call("PATCH", "/api/admin/users/" + id + "/status", t, { status: "Active" });
        check("Reactivate the new user", on.status === 200);
    }

    const logs = await call("GET", "/api/audit-logs?limit=6", t);
    check("Audit log readable", logs.status === 200);
    const rows = logs.data.logs || logs.data.audit_logs || logs.data.rows || [];
    rows.slice(0, 6).forEach(l => console.log("     " + (l.action || JSON.stringify(l)) + (l.details ? " - " + l.details : "")));
})();