// Tests the admin user management routes
// Run with:  node scripts\adminTest.js ADMIN_EMAIL ADMIN_PASSWORD

require("dotenv").config();

const BASE = "http://localhost:" + (process.env.PORT || 5000);
const adminEmail = process.argv[2];
const adminPassword = process.argv[3];

let passed = 0;
let failed = 0;

function check(name, ok) {
    if (ok) {
        passed++;
        console.log("PASS  " + name);
    } else {
        failed++;
        console.log("FAIL  " + name);
    }
}

// Small helper that sends a request and returns status + data
async function call(method, path, body, token) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;

    const res = await fetch(BASE + path, {
        method: method,
        headers: headers,
        body: body ? JSON.stringify(body) : undefined
    });

    let data = {};
    try {
        data = await res.json();
    } catch (e) {}

    return { status: res.status, data: data };
}

async function run() {
    // ---- Login as admin ----
    const login = await call("POST", "/api/users/login", {
        email: adminEmail,
        password: adminPassword
    });
    check("Admin login works", login.status === 200 && !!login.data.token);
    if (!login.data.token) {
        console.log("Login failed, stopping. Check the email, password and login URL.");
        return;
    }
    const token = login.data.token;

    // ---- Security: no token ----
    const noToken = await call("GET", "/api/admin/users");
    check("No token is rejected", noToken.status === 401);

    // ---- Roles ----
    const roles = await call("GET", "/api/admin/roles", null, token);
    check("Roles list returned", roles.status === 200 && Array.isArray(roles.data.roles));
    const studentRole = roles.data.roles.find((r) => r.role_id !== 1);

    // ---- Create ----
    const email = "test" + Date.now() + "@example.com";

    const bad = await call("POST", "/api/admin/users", { full_name: "No Email" }, token);
    check("Missing fields rejected", bad.status === 400);

    const shortPw = await call("POST", "/api/admin/users", {
        full_name: "Test User", email: email, password: "123", role_id: studentRole.role_id
    }, token);
    check("Short password rejected", shortPw.status === 400);

    const created = await call("POST", "/api/admin/users", {
        full_name: "Test User", email: email, password: "test1234", role_id: studentRole.role_id
    }, token);
    check("User created", created.status === 201 && !!created.data.user_id);
    const newId = created.data.user_id;

    const duplicate = await call("POST", "/api/admin/users", {
        full_name: "Test User", email: email, password: "test1234", role_id: studentRole.role_id
    }, token);
    check("Duplicate email rejected", duplicate.status === 400);

    // ---- List and view ----
    const list = await call("GET", "/api/admin/users", null, token);
    check("New user is in the list", list.data.users.some((u) => u.user_id === newId));
    check("Password is never returned", !JSON.stringify(list.data).includes('"password"'));

    // ---- Update ----
    const update = await call("PUT", "/api/admin/users/" + newId, { full_name: "Updated Name" }, token);
    check("User updated", update.status === 200);

    const one = await call("GET", "/api/admin/users/" + newId, null, token);
    check("Updated name is saved", one.data.user && one.data.user.full_name === "Updated Name");

    // ---- Password reset, then the new user logs in ----
    const reset = await call("PATCH", "/api/admin/users/" + newId + "/password", { new_password: "newpass99" }, token);
    check("Password reset works", reset.status === 200);

    const newLogin = await call("POST", "/api/users/login", { email: email, password: "newpass99" });
    check("User can log in with the new password", newLogin.status === 200 && !!newLogin.data.token);

    // ---- A normal user must not reach admin routes ----
    const forbidden = await call("GET", "/api/admin/users", null, newLogin.data.token);
    check("Non-admin is blocked", forbidden.status === 403 || forbidden.status === 401);

    // ---- Deactivate ----
    const deactivate = await call("PATCH", "/api/admin/users/" + newId + "/status", { status: "Inactive" }, token);
    check("User deactivated", deactivate.status === 200);

    const badStatus = await call("PATCH", "/api/admin/users/" + newId + "/status", { status: "Banned" }, token);
    check("Invalid status rejected", badStatus.status === 400);

    // ---- Admin cannot lock themselves out ----
    const me = list.data.users.find((u) => u.email === adminEmail);
    const self = await call("PATCH", "/api/admin/users/" + me.user_id + "/status", { status: "Inactive" }, token);
    check("Admin cannot deactivate themselves", self.status === 400);

    console.log("\nPassed: " + passed + "   Failed: " + failed);
}

run().catch((err) => console.log("ERROR: " + err.message));