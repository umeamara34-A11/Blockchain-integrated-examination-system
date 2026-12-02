// Tests the public verification portal
// Run with:  node scripts\verifyTest.js ADMIN_EMAIL ADMIN_PASSWORD PAPER_ID

require("dotenv").config();
const fs = require("fs");

const BASE = "http://localhost:" + (process.env.PORT || 5000);
const adminEmail = process.argv[2];
const adminPassword = process.argv[3];
const paperId = process.argv[4];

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

// Sends a PDF (as bytes) to the public verify route. No token is used.
async function verifyFile(bytes, reference, type) {
    const form = new FormData();
    form.append("document", new Blob([bytes], { type: type || "application/pdf" }), "paper.pdf");
    if (reference) form.append("reference", String(reference));

    const res = await fetch(BASE + "/api/public/verify", { method: "POST", body: form });

    let data = {};
    try {
        data = await res.json();
    } catch (e) {}

    return { status: res.status, data: data, text: JSON.stringify(data) };
}

// Counts the rows in verification_logs (skipped if the database is not reachable)
async function countLogs() {
    try {
        const db = require("../config/db");
        const [rows] = await db.query("SELECT COUNT(*) AS total FROM verification_logs");
        return rows[0].total;
    } catch (e) {
        return null;
    }
}

async function run() {
    if (!paperId) {
        console.log("Usage: node scripts\\verifyTest.js ADMIN_EMAIL ADMIN_PASSWORD PAPER_ID");
        return;
    }

    // ---- Login only to download a real paper ----
    const login = await fetch(BASE + "/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adminEmail, password: adminPassword })
    });
    const loginData = await login.json();
    check("Admin login works", login.status === 200 && !!loginData.token);
    if (!loginData.token) return;

    // ---- Download the real paper (the server decrypts it) ----
    const dl = await fetch(BASE + "/api/papers/" + paperId + "/download", {
        headers: { Authorization: "Bearer " + loginData.token }
    });
    const original = Buffer.from(await dl.arrayBuffer());
    check("Paper downloaded and looks like a PDF", dl.status === 200 && original.toString("latin1", 0, 4) === "%PDF");
    if (dl.status !== 200) return;

    const logsBefore = await countLogs();

    // ---- 1. The untouched paper must be Authentic ----
    const good = await verifyFile(original, paperId);
    check("Untouched paper is Authentic", good.status === 200 && good.text.includes("Authentic"));

    // ---- 2. The same paper with one change must be Tampered ----
    const edited = Buffer.concat([original, Buffer.from("\n% one extra line added")]);
    const bad = await verifyFile(edited, paperId);
    check("Edited paper is Tampered", bad.status === 200 && bad.text.includes("Tampered"));

    // ---- 3. A paper the system has never seen must be Not Found ----
    const unknown = await verifyFile(Buffer.from("%PDF-1.4 unknown file " + Date.now()));
    check("Unknown paper is Not Found", unknown.status === 200 && unknown.text.includes("Not Found"));

    // ---- 4. Wrong inputs ----
    const notPdf = await verifyFile(Buffer.from("hello"), null, "text/plain");
    check("Non-PDF file is rejected", notPdf.status === 400);

    const noFile = await fetch(BASE + "/api/public/verify", { method: "POST", body: new FormData() });
    check("Request without a file is rejected", noFile.status === 400);

    // ---- 5. Every check is saved in verification_logs ----
    const logsAfter = await countLogs();
    if (logsBefore === null) {
        console.log("SKIP  Verification log check (database not reachable from the test)");
    } else {
        check("Verifications are saved in verification_logs", logsAfter >= logsBefore + 3);
    }

    // ---- Save two sample files for the browser demo ----
    fs.writeFileSync("scripts/sample_authentic.pdf", original);
    fs.writeFileSync("scripts/sample_tampered.pdf", edited);
    console.log("\nSaved scripts\\sample_authentic.pdf and scripts\\sample_tampered.pdf for the demo");

    console.log("Passed: " + passed + "   Failed: " + failed);
    process.exit();
}

run().catch((err) => console.log("ERROR: " + err.message));