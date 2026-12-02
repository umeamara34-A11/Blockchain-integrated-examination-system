// Demo test for Batch 5: logout, change password, lock after 5 wrong passwords, admin reset.
// Usage (server running):  node scripts/batch5Test.js
// It creates ONE new student, uses only that student, and deactivates it at the end.
const BASE = "http://localhost:5000";
let pass = 0, fail = 0;

const check = (name, cond, extra = "") => {
    cond ? pass++ : fail++;
    console.log((cond ? "PASS  " : "FAIL  ") + name + (cond ? "" : "  " + extra));
};

async function call(method, path, body, token) {
    const res = await fetch(BASE + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    return { status: res.status, data };
}

const login = (email, password) => call("POST", "/api/users/login", { email, password });

(async () => {
    try {
        // Setup: admin logs in, a new student signs up and the admin approves it
        const admin = (await login("admin@test.com", "Admin@123")).data.token;
        check("Admin login works", !!admin);

        const email = "batch5" + Date.now() + "@example.com";
        const reg = await call("POST", "/api/users/register",
            { full_name: "Batch5 Test", email, password: "First1234" });
        check("Student signs up", reg.status === 201, "status " + reg.status);
        const id = reg.data.user_id;

        await call("PATCH", "/api/admin/users/" + id + "/status", { status: "Active" }, admin);

        console.log("\n== Change password ==");
        const first = (await login(email, "First1234")).data.token;
        check("Student logs in after approval", !!first);

        let r = await call("POST", "/api/users/change-password",
            { old_password: "WrongOld999", new_password: "Second1234" }, first);
        check("Wrong old password is refused (401)", r.status === 401, "status " + r.status);

        r = await call("POST", "/api/users/change-password",
            { old_password: "First1234", new_password: "Second1234" }, first);
        check("Correct old password changes it (200)", r.status === 200, "status " + r.status);

        r = await call("GET", "/api/users/profile", null, first);
        check("Old token stops working after the change (401)", r.status === 401, "status " + r.status);

        r = await login(email, "First1234");
        check("Old password no longer works (401)", r.status === 401, "status " + r.status);

        const second = (await login(email, "Second1234")).data.token;
        check("New password works", !!second);

        console.log("\n== Logout ==");
        r = await call("GET", "/api/users/profile", null, second);
        check("Token works before logout", r.status === 200, "status " + r.status);
        r = await call("POST", "/api/users/logout", null, second);
        check("Logout succeeds (200)", r.status === 200, "status " + r.status);
        r = await call("GET", "/api/users/profile", null, second);
        check("Same token is dead after logout (401)", r.status === 401, "status " + r.status);

        console.log("\n== Lock after 5 wrong passwords ==");
        for (let i = 1; i <= 5; i++) {
            r = await login(email, "Wrong" + i + "9999");
        }
        check("5th wrong password still answers 401", r.status === 401, "status " + r.status);
        r = await login(email, "Second1234");
        check("Right password is refused while locked (423)", r.status === 423, "status " + r.status);

        console.log("\n== Admin reset clears the lock ==");
        r = await call("PATCH", "/api/admin/users/" + id + "/password", { new_password: "Third12345" }, admin);
        check("Admin resets the password (200)", r.status === 200, "status " + r.status);
        r = await login(email, "Third12345");
        check("Student can log in again right away", r.status === 200, "status " + r.status);

        // Clean up: the test student is deactivated
        await call("PATCH", "/api/admin/users/" + id + "/status", { status: "Inactive" }, admin);
    } catch (error) {
        fail++;
        console.log("TEST STOPPED: " + error.message + " (is the server running?)");
    }
    console.log("\n" + pass + " passed, " + fail + " failed");
    process.exit(fail === 0 ? 0 : 1);
})();
