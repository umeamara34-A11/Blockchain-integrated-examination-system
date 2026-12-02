// Installs a text bundle of files and edits.
//   node scripts\installBundle.js batch5lite.txt
// 1) reads the bundle  2) checks every edit can be made  3) backs up what it touches
// 4) writes everything  5) syntax-checks every .js file and UNDOES it all if one fails.
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");
const bundlePath = process.argv[2] ? path.resolve(process.argv[2]) : "";
if (!bundlePath || !fs.existsSync(bundlePath)) {
    console.log("Usage: node scripts\\installBundle.js <bundle file>");
    process.exit(1);
}

// ---- 1) read the bundle ----
const lines = fs.readFileSync(bundlePath, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n");
const items = [];
let cur = null;
let part = null;
for (const line of lines) {
    if (line.startsWith("@@FILE ")) { cur = { type: "file", path: line.slice(7).trim(), text: [] }; items.push(cur); part = "text"; continue; }
    if (line.startsWith("@@EDIT ")) { cur = { type: "edit", path: line.slice(7).trim(), find: [], replace: [], done: [] }; items.push(cur); part = null; continue; }
    if (line === "@@FIND") { part = "find"; continue; }
    if (line === "@@REPLACE") { part = "replace"; continue; }
    if (line === "@@DONE") { part = "done"; continue; }
    if (line === "@@END") { cur = null; part = null; continue; }
    if (cur && part) cur[part].push(line);
}

// ---- 2) check ----
const problems = [];
if (items.length === 0) problems.push("The bundle file has no @@FILE or @@EDIT lines. Was it pasted completely?");
const texts = new Map();      // path -> { text, crlf, existed }
for (const item of items) {
    const rel = path.normalize(item.path);
    if (path.isAbsolute(rel) || rel.startsWith("..")) { problems.push("Bad path: " + item.path); continue; }
    item.rel = rel;
    if (item.type === "file") {
        const body = item.text.join("\n").replace(/\n+$/, "") + "\n";
        if (body.trim().length < 5) { problems.push("Empty file in bundle: " + item.path); continue; }
        texts.set(rel, { text: body, crlf: false, existed: fs.existsSync(path.join(root, rel)) });
    } else {
        if (!texts.has(rel)) {
            if (!fs.existsSync(path.join(root, rel))) { problems.push("Missing file to edit: " + item.path); continue; }
            const raw = fs.readFileSync(path.join(root, rel), "utf8");
            texts.set(rel, { text: raw.replace(/\r\n/g, "\n"), crlf: raw.includes("\r\n"), existed: true });
        }
        const doc = texts.get(rel);
        const find = item.find.join("\n");
        const replace = item.replace.join("\n");
        const done = item.done.join("\n");
        if (done && doc.text.includes(done)) continue;                 // already applied
        const count = doc.text.split(find).length - 1;
        if (count !== 1) { problems.push(`${item.path}: expected 1 match, found ${count} for: ${find.slice(0, 60)}`); continue; }
        doc.text = doc.text.replace(find, () => replace);
    }
}
if (problems.length > 0) {
    console.log("\nNothing was changed, because of these problems:");
    problems.forEach((p) => console.log("  - " + p));
    console.log("\nSend this list to Claude.");
    process.exit(1);
}

// ---- 3) back up ----
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const backupRoot = path.join(root, "backups", "bundle-" + stamp);
for (const [rel, doc] of texts) {
    if (!doc.existed) continue;
    const dest = path.join(backupRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(root, rel), dest);
}

// ---- 4) write ----
for (const [rel, doc] of texts) {
    const dest = path.join(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, doc.crlf ? doc.text.replace(/\n/g, "\r\n") : doc.text);
}

// ---- 5) syntax check, undo on failure ----
const broken = [];
for (const rel of texts.keys()) {
    if (!rel.endsWith(".js")) continue;
    const check = spawnSync(process.execPath, ["--check", path.join(root, rel)], { encoding: "utf8" });
    if (check.status !== 0) broken.push(rel + "\n" + (check.stderr || "").split("\n").slice(0, 4).join("\n"));
}
if (broken.length > 0) {
    for (const [rel, doc] of texts) {
        const dest = path.join(root, rel);
        if (doc.existed) fs.copyFileSync(path.join(backupRoot, rel), dest);
        else fs.unlinkSync(dest);
    }
    console.log("\nA file has a typing mistake, so EVERYTHING WAS UNDONE:");
    broken.forEach((b) => console.log("  - " + b));
    console.log("\nSend this to Claude.");
    process.exit(1);
}

console.log("\nInstalled " + texts.size + " files:");
for (const [rel, doc] of texts) console.log("  " + (doc.existed ? "updated " : "created ") + rel);
console.log("\nBackup folder: " + path.relative(root, backupRoot));
console.log("Next: restart the server (npm run dev).");