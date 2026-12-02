// Removes the Blockchain (ledger) page from the frontend: the page, its menu item, its route,
// its stylesheet and the "Blockchain" card on the dashboard.
// Run from the frontend folder:   node removeLedger.js
// Everything it changes or removes is first copied to the folder  _removed_ledger\
// so you can put it back. If anything does not match, nothing is changed.
const fs = require("fs");
const path = require("path");

const src = path.join(process.cwd(), "src");
if (!fs.existsSync(path.join(src, "App.jsx"))) {
    console.log("Run this from the frontend folder (the one that contains src\\App.jsx).");
    process.exit(1);
}

// files that are deleted (moved to the backup folder)
const DELETE = ["pages/Blockchain.jsx", "styles/Blockchain.css"];

// small edits: the text must appear exactly once ("done" means it was already applied)
const EDITS = [
    ["App.jsx", `import Blockchain from "./pages/Blockchain";\n`, ``],
    ["App.jsx", `      <Route path="/blockchain" element={<Blockchain />} />\n`, ``],
    ["layouts/Sidebar.jsx", `  FaLink,\n`, ``],
    ["layouts/Sidebar.jsx", `    { name: "Blockchain", icon: <FaLink />, path: "/blockchain" },\n`, ``],
    ["pages/Dashboard.jsx", `  FaLink,\n`, ``],
    ["pages/Dashboard.jsx", `    { title: "Blockchain", value: 92, icon: <FaLink /> },\n`, ``],
    ["pages/Dashboard.jsx", `<li>Blockchain hash generated.</li>`, `<li>Paper hash generated.</li>`],
    // three cards are left, so use three columns
    ["styles/Dashboard.css", `grid-template-columns:repeat(4,1fr);`, `grid-template-columns:repeat(3,1fr);`],
    // unused leftovers in the paper context
    ["context/PaperContext.jsx", `      blockchain: false,\n      hash: "",\n`, ``],
    ["context/PaperContext.jsx", `  function verifyBlockchain(id){

    setPapers(prev =>
      prev.map(p =>
        p.id===id
        ?{
            ...p,
            blockchain:true,
            hash:
            "SHA256-"+Math.random().toString(36).substring(2,15)
          }
        :p
      )
    );

  }

`, ``],
    ["context/PaperContext.jsx", `        rejectPaper,\n        verifyBlockchain\n`, `        rejectPaper\n`],
];

const problems = [];
const docs = new Map();
for (const f of DELETE) if (!fs.existsSync(path.join(src, f))) problems.push("Already removed or missing: " + f);
for (const [file, find, replace] of EDITS) {
    const full = path.join(src, file);
    if (!fs.existsSync(full)) { problems.push("Missing file: " + file); continue; }
    if (!docs.has(file)) {
        const raw = fs.readFileSync(full, "utf8");
        docs.set(file, { raw, text: raw.replace(/\r\n/g, "\n"), crlf: raw.includes("\r\n") });
    }
    const doc = docs.get(file);
    const count = doc.text.split(find).length - 1;
    if (count !== 1) problems.push(`${file}: expected 1 match, found ${count} for: ${find.trim().slice(0, 45)}`);
    else doc.text = doc.text.replace(find, () => replace);
}
if (problems.length) { console.log("Nothing was changed:\n  " + problems.join("\n  ")); process.exit(1); }

// back up, then apply
const backup = path.join(process.cwd(), "_removed_ledger");
for (const f of [...DELETE, ...docs.keys()]) {
    const to = path.join(backup, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(src, f), to);
}
for (const f of DELETE) fs.unlinkSync(path.join(src, f));
for (const [file, doc] of docs) {
    fs.writeFileSync(path.join(src, file), doc.crlf ? doc.text.replace(/\n/g, "\r\n") : doc.text);
}
console.log("Removed " + DELETE.length + " files and changed " + docs.size + " files.");
console.log("Copies of everything are in _removed_ledger\\");
console.log("\nNext:  npm run build");
