// Batch 4: course assignments, rejection reason, duplicate guard, department rule.
// Run from the backend folder:  node scripts\applyBatch4.js
// 1) checks that every edit can be made (if not, NOTHING is changed)
// 2) backs up every file it will touch into backups\batch4-<time>\
// 3) edits the old files
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

// ---------------------------------------------------------------
// Small edits to existing files.  find -> replace, find must appear once.
// "done" is a piece of text that is only there once the edit was made.
// ---------------------------------------------------------------
const edits = [
    // ---- faculty can only submit for an assigned course, and not twice ----
    { file: "controllers/paperController.js",
      find: "const check = await validateSubmission(req, final_course_id, course_code, total_marks);",
      done: "[batch4] course must be assigned",
      replace:
`// [batch4] course must be assigned to this faculty member for this semester
        const [assigned] = await db.query(
            "SELECT assignment_id FROM course_assignments WHERE course_id = ? AND faculty_id = ? AND semester_id = ? LIMIT 1",
            [final_course_id, faculty_id, final_semester_id]
        );
        if (assigned.length === 0) {
            return res.status(403).json({
                message: "This course is not assigned to you for this semester"
            });
        }

        // [batch4] the same paper cannot be submitted twice while it is Pending or Approved
        const [duplicate] = await db.query(
            \`SELECT paper_id FROM faculty_exam_papers
             WHERE faculty_id = ? AND course_id = ? AND semester_id = ? AND exam_type = ?
             AND status IN ('Pending', 'Approved') LIMIT 1\`,
            [faculty_id, final_course_id, final_semester_id, exam_type]
        );
        if (duplicate.length > 0) {
            return res.status(409).json({
                message: "A paper for this course, semester and exam type is already submitted (paper " +
                    duplicate[0].paper_id + ")"
            });
        }

        const check = await validateSubmission(req, final_course_id, course_code, total_marks);` },

    // ---- review: reason for rejection + own department only ----
    { file: "controllers/paperController.js",
      find: "connection = await db.getConnection();",
      done: "[batch4] a rejection needs a reason",
      replace:
`// [batch4] a rejection needs a reason
        if (status === "Rejected" &&
            !(typeof review_comment === "string" && review_comment.trim().length >= 5)) {
            return res.status(400).json({
                message: "A rejection needs a reason (at least 5 characters)"
            });
        }

        // [batch4] a HOD can only review papers of their own department
        const [scope] = await db.query(
            \`SELECT h.department_id AS hod_department, f.department_id AS faculty_department
             FROM faculty_exam_papers p
             JOIN users f ON f.user_id = p.faculty_id
             JOIN users h ON h.user_id = ?
             WHERE p.paper_id = ?\`,
            [reviewer_id, paper_id]
        );
        if (scope.length > 0 && scope[0].hod_department !== null &&
            scope[0].hod_department !== scope[0].faculty_department) {
            return res.status(403).json({
                message: "This paper belongs to another department"
            });
        }

        connection = await db.getConnection();` },
    { file: "controllers/paperController.js",
      find: "WHERE status = 'Pending'",
      done: "faculty_id IN (SELECT user_id FROM users WHERE department_id",
      replace:
`WHERE status = 'Pending'
             AND (
                 (SELECT department_id FROM users WHERE user_id = \${Number(req.user.user_id)}) IS NULL
                 OR faculty_id IN (SELECT user_id FROM users WHERE department_id =
                     (SELECT department_id FROM users WHERE user_id = \${Number(req.user.user_id)}))
             )` },

    // ---- new route ----
    { file: "server.js",
      find: "app.use(\"/api/admin\", require(\"./routes/adminRoutes\"));",
      done: "./routes/assignmentRoutes",
      replace:
`app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/assignments", require("./routes/assignmentRoutes"));` },
];

// ---------------------------------------------------------------
// helpers
// ---------------------------------------------------------------
const read = (rel) => {
    const raw = fs.readFileSync(path.join(root, rel), "utf8");
    const crlf = raw.includes("\r\n");
    return { text: raw.replace(/\r\n/g, "\n"), crlf };
};
const toDisk = (text, crlf) => (crlf ? text.replace(/\n/g, "\r\n") : text);

// 1) plan every change in memory first
const problems = [];
for (const need of ["controllers/assignmentController.js", "routes/assignmentRoutes.js"]) {
    if (!fs.existsSync(path.join(root, need))) problems.push("Create this file first: " + need);
}
const planned = new Map();      // rel path -> { text, crlf }
const get = (rel) => {
    if (!planned.has(rel)) planned.set(rel, read(rel));
    return planned.get(rel);
};

let skipped = 0;
for (const e of edits) {
    try {
        const doc = get(e.file);
        if (doc.text.includes(e.done)) { skipped++; continue; }          // already applied
        const count = doc.text.split(e.find).length - 1;
        if (count !== 1) {
            problems.push(`${e.file}: expected 1 match, found ${count} for: ${e.find.slice(0, 60)}`);
            continue;
        }
        doc.text = doc.text.replace(e.find, () => e.replace);
    } catch (err) {
        problems.push(`${e.file}: ${err.message}`);
    }
}

if (problems.length > 0) {
    console.log("\nNothing was changed, because of these problems:");
    problems.forEach((p) => console.log("  - " + p));
    console.log("\nSend this list to Claude.");
    process.exit(1);
}

// 2) back up
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const backupRoot = path.join(root, "backups", "batch4-" + stamp);
const backup = (rel) => {
    const src = path.join(root, rel);
    if (!fs.existsSync(src)) return;
    const dest = path.join(backupRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
};
planned.forEach((doc, rel) => backup(rel));

// 3) write
for (const [rel, doc] of planned) {
    fs.writeFileSync(path.join(root, rel), toDisk(doc.text, doc.crlf));
}

console.log("\nBatch 4 applied.");
console.log("  edits made     : " + (edits.length - skipped) + " (already present: " + skipped + ")");
console.log("  backup folder  : " + path.relative(root, backupRoot));
console.log("\nNext: restart the server (npm run dev).");