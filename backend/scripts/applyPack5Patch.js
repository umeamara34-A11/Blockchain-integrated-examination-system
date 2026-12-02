// Mounts the invigilator routes and the ledger routes in server.js.
// Safe: makes a .bak copy first and changes nothing unless the spot is found exactly once.
// Run from D:\FYP\backend:  node scripts/applyPack5Patch.js
const fs = require("fs");
const path = require("path");

const root = process.env.PATCH_ROOT || path.join(__dirname, "..");
const file = path.join(root, "server.js");
if (!fs.existsSync(file)) { console.log("NOT FOUND:", file); process.exit(1); }
let text = fs.readFileSync(file, "utf8");

if (text.includes("invigilatorRoutes")) { console.log("Already patched - nothing changed."); process.exit(0); }

const find = /app\.use\("\/api\/students", require\("\.\/routes\/studentExamRoutes"\)\);/g;
const count = (text.match(find) || []).length;
if (count !== 1) {
    console.log(`STOPPED: the student routes line was found ${count} times (expected 1). Run applyExamStudentPatch.js first. Nothing was changed.`);
    process.exit(1);
}

fs.copyFileSync(file, file + ".before-pack5.bak");
text = text.replace(find, (m) => `${m}
app.use("/api/invigilator", require("./routes/invigilatorRoutes"));
app.use("/api", require("./routes/ledgerRoutes"));`);
fs.writeFileSync(file, text);
console.log("Patched: server.js (2 routes added, backup saved). Done.");
