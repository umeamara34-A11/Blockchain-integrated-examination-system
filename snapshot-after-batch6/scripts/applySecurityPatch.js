// Adds the security steps to paperController.js and validationRoutes.js.
// Safe: it makes .bak copies first and changes NOTHING unless every spot is found exactly once.
// Run from D:\FYP\backend:  node scripts/applySecurityPatch.js
const fs = require("fs");
const path = require("path");

const root = process.env.PATCH_ROOT || path.join(__dirname, "..");
const files = {
    controller: path.join(root, "controllers", "paperController.js"),
    routes: path.join(root, "routes", "validationRoutes.js"),
};

const edits = {
    controller: [
        { name: "require line",
          find: /(const \{ validateSubmission, saveQuestions \} = require\("\.\.\/services\/paperValidationService"\);)/g,
          to: (m) => `${m}\nconst security = require("../services/securityService");` },
        { name: "hash and sign before insert",
          find: /const file_path = req\.file\.path;/g,
          to: (m) => `${m}\n        const sec = await security.prepareSubmission(faculty_id, file_path);` },
        { name: "insert columns",
          find: /file_path,(\s*)status(\s*)\)(\s*)VALUES \(\?, \?, \?, \?, \?, \?, \?, \?, 'Pending'\)/g,
          to: (m, a, b, c) => `file_path,${a}paper_hash,${a}faculty_signature,${a}status${b})${c}VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')` },
        { name: "insert values",
          find: /Number\(total_marks\),(\s*)file_path(\s*)\]/g,
          to: (m, a, b) => `Number(total_marks),${a}file_path,${a}sec.paper_hash,${a}sec.faculty_signature${b}]` },
        { name: "ledger record after questions",
          find: /await saveQuestions\(result\.insertId, check\.questions, check\.clos\);/g,
          to: (m) => `${m}

        try {
            await security.recordSubmission(result.insertId, faculty_id, sec.paper_hash);
        } catch (secErr) {
            await security.removePaper(result.insertId);
            throw secErr;
        }` },
        { name: "review select",
          find: /paper_id,(\s*)exam_type,(\s*)total_marks(\s*)FROM faculty_exam_papers(\s*)WHERE paper_id = \?(\s*)AND status = 'Pending'/g,
          to: (m, a, b, c, d, e) => `paper_id,${a}faculty_id,${a}file_path,${a}paper_hash,${a}faculty_signature,${a}exam_type,${b}total_marks${c}FROM faculty_exam_papers${d}WHERE paper_id = ?${e}AND status = 'Pending'` },
        { name: "check before review",
          find: /(return res\.status\(404\)\.json\(\{\s*message:\s*"Pending examination paper not found"\s*\}\);\s*\}\s*const paper = papers\[0\];)/g,
          to: (m) => `${m}

        const secCheck = await security.checkBeforeReview(connection, paper);
        if (!secCheck.ok) {
            await connection.rollback();
            return res.status(409).json({ message: secCheck.message });
        }` },
        { name: "sign after review",
          find: /review_comment \|\| null(\s*)\]\s*\);/g,
          to: (m) => `${m}

        await security.recordReview(connection, paper, status, reviewer_id);` },
    ],
    routes: [
        { name: "require line",
          find: /(const \{ listCourses, getCourse, listPlos \} = require\("\.\.\/controllers\/curriculumController"\);)/g,
          to: (m) => `${m}\nconst { verifyPaper } = require("../controllers/securityController");` },
        { name: "verify route",
          find: /module\.exports = router;/g,
          to: () => `// paper integrity check: file hash, signatures and ledger
router.get("/papers/:paper_id/verify", authenticateUser, allowRoles(1, 2, 3, 4), verifyPaper);

module.exports = router;` },
    ],
};

// 1. read everything and check every spot is found exactly once
const texts = {};
for (const key of Object.keys(files)) {
    if (!fs.existsSync(files[key])) { console.log("NOT FOUND:", files[key]); process.exit(1); }
    texts[key] = fs.readFileSync(files[key], "utf8");
    if (texts[key].includes("securityService") || texts[key].includes("securityController")) {
        console.log("Already patched:", path.basename(files[key]), "- nothing changed.");
        process.exit(0);
    }
    for (const e of edits[key]) {
        const n = (texts[key].match(e.find) || []).length;
        if (n !== 1) {
            console.log(`STOPPED: "${e.name}" found ${n} times in ${path.basename(files[key])} (expected 1). Nothing was changed.`);
            process.exit(1);
        }
    }
}

// 2. back up, then apply
for (const key of Object.keys(files)) {
    fs.copyFileSync(files[key], files[key] + ".before-security.bak");
    let t = texts[key];
    for (const e of edits[key]) t = t.replace(e.find, e.to);
    fs.writeFileSync(files[key], t);
    console.log("Patched:", path.basename(files[key]), `(${edits[key].length} changes, backup saved)`);
}
console.log("Done.");
