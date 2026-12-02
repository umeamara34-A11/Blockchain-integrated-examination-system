// Installs security pack 8 (pack 7 hardening + real blockchain).   Run from the backend folder:   node pack8\install.js
// 1) checks everything can be applied  2) backs up every file it touches into backups\pack8-<time>\
// 3) writes the new files and edits  4) syntax-checks every .js file and UNDOES it all if one fails.
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");
const filesDir = path.join(__dirname, "files");

// whole files that are replaced or added
const FILES = [
    "utils/crypto.js",
    "services/securityService.js",
    "services/chainService.js",
    "contracts/PaperRegistry.sol",
    "scripts/deployContract.js",
    "scripts/chainTest.js",
    "scripts/chainShow.js",
    "scripts/syncChain.js",
    "scripts/securityMigrate.js",
    "scripts/securityDbCheck.js",
    "scripts/securityLogicTest.js",
    "scripts/resetAnchor.js",
];

// small edits (find text must appear exactly once; "done" means already applied)
const EDITS = [
    {
        file: "controllers/paperController.js",
        find: `        await connection.commit();\n        await security.auditLog(reviewer_id, "PAPER_"`,
        replace: `        await connection.commit();\n        await security.saveAnchor();\n        await security.auditLog(reviewer_id, "PAPER_"`,
        done: `await security.saveAnchor();`,
    },
    {
        file: "controllers/ledgerController.js",
        find: `const { verifyChain } = require("../services/securityService");`,
        replace: `const { verifyChain, checkAnchor, saveAnchor } = require("../services/securityService");`,
        done: `checkAnchor, saveAnchor }`,
    },
    {
        file: "controllers/ledgerController.js",
        find: `        const audit = await checkAuditChain();\n`,
        replace: `        const audit = await checkAuditChain();\n        const anchor = await checkAnchor(db);\n        if (ledger.intact && audit.intact) await saveAnchor();   // move the anchor forward\n`,
        done: `const anchor = await checkAnchor(db);`,
    },
    {
        file: "controllers/ledgerController.js",
        find: `            verified: ledger.intact && audit.intact,`,
        replace: `            verified: ledger.intact && audit.intact && anchor.ok,\n            anchor: anchor,`,
        done: `audit.intact && anchor.ok`,
    },
];

const fail = (msg) => { console.log("\nNothing was changed. " + msg); process.exit(1); };
const problems = [];

// ---- 1) check ----
for (const f of FILES) if (!fs.existsSync(path.join(filesDir, f))) problems.push("Missing in pack: " + f);
const planned = new Map();   // rel path -> new text
for (const e of EDITS) {
    const full = path.join(root, e.file);
    if (!fs.existsSync(full)) { problems.push("Missing file to edit: " + e.file); continue; }
    if (!planned.has(e.file)) {
        const raw = fs.readFileSync(full, "utf8");
        planned.set(e.file, { text: raw.replace(/\r\n/g, "\n"), crlf: raw.includes("\r\n") });
    }
    const doc = planned.get(e.file);
    if (doc.text.includes(e.done)) continue;
    const count = doc.text.split(e.find).length - 1;
    if (count !== 1) { problems.push(`${e.file}: expected 1 match, found ${count} for: ${e.find.slice(0, 50)}`); continue; }
    doc.text = doc.text.replace(e.find, () => e.replace);
}
if (!fs.existsSync(path.join(root, "services", "securityService.js"))) problems.push("Run this from the backend folder (services\\securityService.js not found).");
if (problems.length) fail(problems.join("\n"));

// ---- 2) back up ----
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const backupDir = path.join(root, "backups", "pack8-" + stamp);
const touched = [...new Set([...FILES, ...planned.keys()])];
const existed = new Map();
for (const rel of touched) {
    const full = path.join(root, rel);
    existed.set(rel, fs.existsSync(full));
    if (existed.get(rel)) {
        fs.mkdirSync(path.dirname(path.join(backupDir, rel)), { recursive: true });
        fs.copyFileSync(full, path.join(backupDir, rel));
    }
}
console.log("Backed up " + [...existed.values()].filter(Boolean).length + " files to backups\\pack8-" + stamp);

// ---- 3) write ----
const undo = () => {
    for (const rel of touched) {
        const full = path.join(root, rel);
        if (existed.get(rel)) fs.copyFileSync(path.join(backupDir, rel), full);
        else if (fs.existsSync(full)) fs.unlinkSync(full);
    }
};
try {
    for (const f of FILES) {
        const full = path.join(root, f);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.copyFileSync(path.join(filesDir, f), full);
    }
    for (const [rel, doc] of planned) {
        fs.writeFileSync(path.join(root, rel), doc.crlf ? doc.text.replace(/\n/g, "\r\n") : doc.text);
    }

    // ---- 4) syntax check ----
    for (const rel of touched.filter(f => f.endsWith(".js"))) {
        const r = spawnSync(process.execPath, ["--check", path.join(root, rel)], { encoding: "utf8" });
        if (r.status !== 0) throw new Error("Syntax error in " + rel + "\n" + r.stderr);
    }
} catch (e) {
    undo();
    fail("Everything was put back as it was. Reason: " + e.message);
}

console.log("Installed " + FILES.length + " files and " + EDITS.length + " edits. All files pass the syntax check.");
console.log("\nNext:  npm install ethers@6 solc@0.8.26");
