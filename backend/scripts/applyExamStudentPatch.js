// Mounts the new Exam Cell and Student routes in server.js.
// Safe: makes a .bak copy first and changes nothing unless every spot is found exactly once.
// Run from D:\FYP\backend:  node scripts/applyExamStudentPatch.js
const fs = require("fs");
const path = require("path");

const root = process.env.PATCH_ROOT || path.join(__dirname, "..");
const file = path.join(root, "server.js");
if (!fs.existsSync(file)) { console.log("NOT FOUND:", file); process.exit(1); }
let text = fs.readFileSync(file, "utf8");

if (text.includes("examCellRoutes")) { console.log("Already patched - nothing changed."); process.exit(0); }

const edits = [
    { name: "exam routes",
      find: /app\.use\("\/api\/exams", examRoutes\);/g,
      to: (m) => `${m}\napp.use("/api/exams", require("./routes/examCellRoutes"));` },
    { name: "student routes",
      find: /app\.use\("\/api\/students", studentRoutes\);/g,
      to: (m) => `${m}\napp.use("/api/students", require("./routes/studentExamRoutes"));` },
];

for (const e of edits) {
    const n = (text.match(e.find) || []).length;
    if (n !== 1) { console.log(`STOPPED: "${e.name}" found ${n} times (expected 1). Nothing was changed.`); process.exit(1); }
}

fs.copyFileSync(file, file + ".before-examstudent.bak");
for (const e of edits) text = text.replace(e.find, e.to);
fs.writeFileSync(file, text);
console.log("Patched: server.js (2 changes, backup saved). Done.");
