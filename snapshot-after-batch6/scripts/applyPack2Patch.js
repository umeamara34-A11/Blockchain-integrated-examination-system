// Adds the PDF download route and the public verification route to validationRoutes.js.
// Safe: makes a .bak copy first and changes nothing unless every spot is found exactly once.
// Run from D:\FYP\backend:  node scripts/applyPack2Patch.js
const fs = require("fs");
const path = require("path");

const root = process.env.PATCH_ROOT || path.join(__dirname, "..");
const file = path.join(root, "routes", "validationRoutes.js");
if (!fs.existsSync(file)) { console.log("NOT FOUND:", file); process.exit(1); }
let text = fs.readFileSync(file, "utf8");

if (text.includes("publicController")) { console.log("Already patched - nothing changed."); process.exit(0); }

const edits = [
    { name: "require line",
      find: /const \{ verifyPaper \} = require\("\.\.\/controllers\/securityController"\);/g,
      to: () => `const { verifyPaper, downloadPaper } = require("../controllers/securityController");
const { publicVerifyRoute } = require("../controllers/publicController");` },
    { name: "routes",
      find: /router\.get\("\/papers\/:paper_id\/verify", authenticateUser, allowRoles\(1, 2, 3, 4\), verifyPaper\);/g,
      to: (m) => `${m}

// open the stored PDF (decrypted, only if unchanged): own faculty, HOD, Exam Cell, admin
router.get("/papers/:paper_id/download", authenticateUser, allowRoles(1, 2, 3, 4), downloadPaper);

// public verification, no login: upload a PDF and compare it with the ledger
router.post("/public/verify", publicVerifyRoute);` },
];

for (const e of edits) {
    const n = (text.match(e.find) || []).length;
    if (n !== 1) { console.log(`STOPPED: "${e.name}" found ${n} times (expected 1). Nothing was changed.`); process.exit(1); }
}
fs.copyFileSync(file, file + ".before-pack2.bak");
for (const e of edits) text = text.replace(e.find, e.to);
fs.writeFileSync(file, text);
console.log("Patched: validationRoutes.js (2 changes, backup saved). Done.");
