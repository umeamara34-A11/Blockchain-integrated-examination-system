// Attack test for the paper-security code. Needs NO database and touches NO real data:
// it uses a fake in-memory database, a random key and a temporary anchor file.
// It also contains a fake copy of the smart contract that follows the same rules as PaperRegistry.sol.
// Run:  node scripts\securityLogicTest.js
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
process.env.KEY_SECRET = crypto.randomBytes(32).toString("hex");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p7-"));
process.env.ANCHOR_FILE = path.join(tmp, "anchors", "ledger_anchor.json");

const clone = (o) => JSON.parse(JSON.stringify(o));
let S = { keys: [], papers: [], questions: {}, blocks: [], audit: [], reviews: [], vlogs: [], nextKey: 1, nextTx: 1, nextLog: 1, nextRev: 1 };
let snap = null;
const n = (s) => s.replace(/\s+/g, " ").trim();

async function query(sql, p = []) {
  sql = n(sql);
  const paper = (id) => S.papers.find(x => x.paper_id === Number(id));
  let m;
  if (/SELECT private_key_encrypted FROM user_keys/.test(sql)) return [S.keys.filter(k => k.user_id === p[0] && k.is_active && k.private_key_encrypted).sort((a,b)=>b.key_id-a.key_id).slice(0,1)];
  if (/INSERT INTO user_keys/.test(sql)) { S.keys.push({ key_id: S.nextKey++, user_id: p[0], public_key: p[1], private_key_encrypted: p[2], key_fingerprint: p[3], is_active: 1 }); return [{}]; }
  if (/SELECT public_key FROM user_keys/.test(sql)) return [S.keys.filter(k => k.user_id === p[0])];
  if (/FROM paper_questions pq/.test(sql)) return [S.questions[p[0]] || []];
  if (/SELECT faculty_id, course_id, semester_id, course_code, course_name, exam_type, total_marks FROM faculty_exam_papers/.test(sql)) return [S.papers.filter(x => x.paper_id === p[0])];
  if (/SELECT file_path FROM faculty_exam_papers/.test(sql)) return [S.papers.filter(x => x.paper_id === p[0])];
  if (/SELECT encryption_iv FROM faculty_exam_papers/.test(sql)) return [S.papers.filter(x => x.paper_id === p[0])];
  if (/SELECT paper_id, faculty_id, file_path, paper_hash, faculty_signature, encryption_iv, status FROM faculty_exam_papers/.test(sql)) return [S.papers.filter(x => x.paper_id === p[0])];
  if (/UPDATE faculty_exam_papers SET encryption_iv/.test(sql)) { paper(p[1]).encryption_iv = p[0]; return [{}]; }
  if (/UPDATE faculty_exam_papers SET faculty_signature/.test(sql)) { paper(p[1]).faculty_signature = p[0]; return [{}]; }
  if (/UPDATE faculty_exam_papers SET blockchain_tx_id/.test(sql)) { paper(p[1]).blockchain_tx_id = p[0]; return [{}]; }
  if (/UPDATE faculty_exam_papers SET hod_id/.test(sql)) { const x = paper(p[3]); x.hod_id = p[0]; x.hod_signature = p[1]; return [{}]; }
  if (/SELECT tx_hash, block_number FROM blockchain_transactions/.test(sql)) { const l = S.blocks[S.blocks.length - 1]; return [l ? [l] : []]; }
  if (/INSERT INTO blockchain_transactions/.test(sql)) {
    const [tx_hash, document_type, reference_id, document_hash, block_number, network, submitted_by, signer_key_fp, action] = p;
    const row = { tx_id: S.nextTx++, tx_hash, document_type, reference_id, document_hash, block_number, network, submitted_by, signer_key_fp, action, created_at: new Date() };
    S.blocks.push(row); return [{ insertId: row.tx_id }];
  }
  if (/SELECT tx_id, tx_hash, document_type.*FROM blockchain_transactions WHERE network/.test(sql)) return [S.blocks.slice()];
  if (/SELECT tx_id, document_hash, submitted_by, signer_key_fp, action FROM blockchain_transactions/.test(sql)) return [S.blocks.filter(b => b.reference_id === p[0] && b.document_type === "Paper")];
  if (/SELECT tx_hash FROM blockchain_transactions WHERE tx_id/.test(sql)) return [S.blocks.filter(b => b.tx_id === p[0])];
  if (/SELECT document_type, reference_id, block_number, created_at FROM blockchain_transactions/.test(sql)) return [S.blocks.filter(b => b.document_hash === p[0]).slice(0, 1)];
  if (/SELECT log_hash FROM audit_logs WHERE log_hash IS NOT NULL/.test(sql)) { const l = S.audit[S.audit.length - 1]; return [l ? [l] : []]; }
  if (/SELECT log_id, log_hash FROM audit_logs/.test(sql)) { const l = S.audit[S.audit.length - 1]; return [l ? [l] : []]; }
  if (/SELECT log_hash FROM audit_logs WHERE log_id/.test(sql)) return [S.audit.filter(a => a.log_id === p[0])];
  if (/INSERT INTO audit_logs/.test(sql)) { S.audit.push({ log_id: S.nextLog++, log_hash: p[7] }); return [{}]; }
  if (/SELECT reviewer_id, decision, signature FROM paper_review_history/.test(sql)) return [S.reviews.filter(r => r.paper_id === p[0]).sort((a,b)=>b.review_id-a.review_id).slice(0,1)];
  if (/UPDATE paper_review_history SET signature/.test(sql)) { const r = S.reviews.filter(r => r.paper_id === p[1] && r.reviewer_id === p[2]).pop(); r.signature = p[0]; return [{}]; }
  if (/SELECT status FROM faculty_exam_papers/.test(sql)) return [S.papers.filter(x => x.paper_id === p[0])];
  if (/INSERT INTO chain_receipts/.test(sql)) { S.receipts = S.receipts || []; S.receipts.push({ paper_id: p[0], action: p[1], eth_tx_hash: p[2], eth_block: p[3] }); return [{}]; }
  if (/FROM chain_receipts/.test(sql)) return [(S.receipts || []).filter(r => r.paper_id === p[0])];
  if (/INSERT INTO verification_logs/.test(sql)) { S.vlogs.push(p); return [{}]; }
  throw new Error("fake db: unknown SQL: " + sql.slice(0, 100));
}
const conn = { query, async beginTransaction() { snap = clone(S); }, async commit() { snap = null; }, async rollback() { if (snap) S = snap; }, release() {} };
const fakeDb = { query, getConnection: async () => conn };
// A fake smart contract. It follows the same rules as PaperRegistry.sol.
const fakeChain = {
  enabled: true, down: false, first: 0, store: {}, block: 100,
  isEnabled() { return this.enabled; },
  firstTxId() { return this.first; },
  contractAddress() { return "0xFAKE"; },
  async record(paperId, docHash, sigHash, keyFp, action) {
    if (this.down) throw new Error("connect ECONNREFUSED");
    const list = (this.store[paperId] = this.store[paperId] || []);
    const A = { Submitted: 1, Approved: 2, Rejected: 3 }[action];
    if (list.length === 0 ? A !== 1 : (A === 1 || list.length !== 1 || list[0].docHash !== docHash)) throw new Error("execution reverted");
    list.push({ action, docHash, sigHash, keyFp, time: new Date().toISOString(), by: "0xOWNER" });
    return { txHash: "0x" + crypto.randomBytes(32).toString("hex"), blockNumber: ++this.block, contract: "0xFAKE" };
  },
  async getRecords(paperId) {
    if (this.down) throw new Error("connect ECONNREFUSED");
    return (this.store[paperId] || []).map(r => ({ ...r }));
  },
};
const chainPath = require.resolve("../services/chainService");
require.cache[chainPath] = { id: chainPath, filename: chainPath, loaded: true, exports: fakeChain };

// give the security service the fake database instead of the real one
const dbPath = require.resolve("../config/db");
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakeDb };
const sec = require("../services/securityService");
const c = require("../utils/crypto");

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? pass++ : fail++; console.log((cond ? "  PASS  " : "  FAIL  ") + name + (cond ? "" : "  -> " + (extra || ""))); };

async function newPaper(id, faculty = 2) {
  const f = path.join(tmp, "paper" + id + ".pdf");
  fs.writeFileSync(f, "%PDF-1.4 test paper " + id + " " + crypto.randomBytes(8).toString("hex"));
  const s = await sec.prepareSubmission(faculty, f);
  S.papers.push({ paper_id: id, faculty_id: faculty, course_id: 3, semester_id: 2, course_code: "ITC301", course_name: "Web Engineering",
    exam_type: "Final", total_marks: 50, file_path: f, paper_hash: s.paper_hash, faculty_signature: s.faculty_signature, hod_signature: null, encryption_iv: null, status: "Pending" });
  S.questions[id] = [{ question_no: 1, question_text: "Q1", marks: 25, clo_code: "CLO1" }, { question_no: 2, question_text: "Q2", marks: 25, clo_code: "CLO2" }];
  await sec.recordSubmission(id, faculty, s.paper_hash);
}
async function review(id, decision, hod = 3) {
  const p = S.papers.find(x => x.paper_id === id);
  const chk = await sec.checkBeforeReview(conn, p, decision);
  if (!chk.ok) return chk;
  p.status = decision;
  S.reviews.push({ review_id: S.nextRev++, paper_id: id, reviewer_id: hod, decision, signature: null });
  await sec.recordReview(conn, p, decision, hod);
  await sec.saveAnchor();
  return chk;
}
const verify = (id) => sec.verifyPaperIntegrity(id);
const keep = () => ({ s: clone(S), chain: clone(fakeChain.store) });
const restore = (x) => { S = clone(x.s); fakeChain.store = clone(x.chain); };

(async () => {
  console.log("\n== Normal flow ==");
  await newPaper(1);
  let v = await verify(1);
  ok("submitted paper verifies", v.verified, JSON.stringify(v.checks));
  ok("faculty key is pinned (no warning)", v.warnings.length === 0, v.warnings);
  ok("details bound to signature", v.checks.details_bound_to_signature === true);
  ok("file is encrypted", v.checks.file_encrypted === true);
  ok("ledger block carries Submitted + key fingerprint", S.blocks[0].action === "Submitted" && S.blocks[0].signer_key_fp.length === 64 && S.blocks[0].tx_hash.startsWith("s2:"));
  ok("anchor file written", fs.existsSync(process.env.ANCHOR_FILE));
  ok("HOD approves", (await review(1, "Approved")).ok);
  v = await verify(1);
  ok("approved paper verifies", v.verified, JSON.stringify(v.checks));
  ok("status matches ledger", v.checks.status_matches_ledger === true);
  ok("public verify = Authentic", (await sec.publicVerify(S.papers[0].paper_hash, 1, "x")).result === "Authentic");

  await newPaper(2); // pending
  await newPaper(3); await review(3, "Rejected");
  const base = keep();
  const baseAnchor = fs.readFileSync(process.env.ANCHOR_FILE, "utf8");
  const reset = () => { restore(base); fs.writeFileSync(process.env.ANCHOR_FILE, baseAnchor); };

  console.log("\n== Attack 1: forged approval (fake HOD key + fake signature + status) on a Pending paper ==");
  {
    const fake = c.generateRsaKeyPair();
    S.keys.push({ key_id: 99, user_id: 3, public_key: fake.publicKey, private_key_encrypted: null, is_active: 1 });
    const p2 = S.papers.find(x => x.paper_id === 2);
    p2.status = "Approved";
    const qh = await sec.questionsHash(conn, 2);
    const sig = c.signHash(`${p2.paper_hash}:2:Approved:${qh}`, fake.privateKey);
    S.reviews.push({ review_id: 50, paper_id: 2, reviewer_id: 3, decision: "Approved", signature: sig });
    v = await verify(2);
    ok("forged approval is rejected", v.verified === false, JSON.stringify(v.checks));
    ok("   because ledger has no approval", v.checks.status_matches_ledger === false);
    ok("public verify not Authentic", (await sec.publicVerify(p2.paper_hash, 2, "x")).result !== "Authentic");
    reset();
  }
  console.log("\n== Attack 2: fake key for the faculty + re-signed paper (approved paper 1) ==");
  {
    const fake = c.generateRsaKeyPair();
    S.keys.push({ key_id: 98, user_id: 2, public_key: fake.publicKey, private_key_encrypted: null, is_active: 1 });
    const p1 = S.papers[0];
    const qh = await sec.questionsHash(conn, 1);
    const mh = c.sha256(JSON.stringify([2, 3, 2, "ITC301", "Web Engineering", "Final", 50]));
    p1.faculty_signature = c.signHash(`${p1.paper_hash}|${qh}|${mh}`, fake.privateKey);
    v = await verify(1);
    ok("re-signed with fake key is rejected", v.checks.faculty_signature_valid === false && !v.verified, JSON.stringify(v.checks));
    reset();
  }
  console.log("\n== Attack 3: change marks / exam type after approval ==");
  { S.papers[0].total_marks = 100; v = await verify(1); ok("changed total_marks detected", !v.verified && v.checks.faculty_signature_valid === false); reset();
    S.papers[0].exam_type = "Mid"; v = await verify(1); ok("changed exam_type detected", !v.verified); reset();
    S.papers[0].course_id = 4; v = await verify(1); ok("changed course detected", !v.verified); reset(); }
  console.log("\n== Attack 4: flip Rejected -> Approved, and Approved -> Pending ==");
  { S.papers.find(x => x.paper_id === 3).status = "Approved"; v = await verify(3); ok("rejected->approved detected", !v.verified, JSON.stringify(v.checks)); reset();
    S.papers[0].status = "Pending"; v = await verify(1); ok("approved->pending detected", !v.verified); reset(); }
  console.log("\n== Attack 5: ledger edits ==");
  { S.blocks[0].document_hash = "f".repeat(64); ok("edited block detected", !sec.checkChainRows(S.blocks).intact); reset();
    // attacker edits and recomputes with plain sha256 (no secret)
    const b = S.blocks[1]; b.document_hash = "e".repeat(64);
    b.tx_hash = "s2:" + c.sha256([S.blocks[0].tx_hash, b.document_type, b.reference_id, b.document_hash, b.block_number, b.submitted_by, b.signer_key_fp, b.action].join("|"));
    ok("recomputed without the secret detected", !sec.checkChainRows(S.blocks).intact); reset();
    S.blocks.pop(); v = await sec.verifyChain(conn); ok("deleting the last block detected by anchor", v.intact === false && /missing|cut/.test(v.reason || ""), JSON.stringify(v)); reset();
    S.blocks.splice(1, 1); ok("deleting a middle block detected", !sec.checkChainRows(S.blocks).intact); reset();
    const t = S.blocks.slice(); [t[1], t[2]] = [t[2], t[1]]; ok("reordering detected", !sec.checkChainRows(t).intact); reset();
    const plain = S.blocks.slice(); plain.push({ ...plain[0], tx_id: 77, block_number: 99, tx_hash: "a".repeat(64) });
    ok("plain block after sealed blocks rejected (downgrade)", !sec.checkChainRows(plain).intact); }
  console.log("\n== Attack 6: anchor file ==");
  { fs.writeFileSync(process.env.ANCHOR_FILE, baseAnchor.replace(/"tx_id": \d+/, '"tx_id": 1')); v = await sec.verifyChain(conn); ok("edited anchor file detected", v.intact === false, JSON.stringify(v)); reset(); }
  console.log("\n== Attack 7: stored file ==");
  { const f = S.papers[0].file_path; const buf = fs.readFileSync(f); const orig = Buffer.from(buf); buf[buf.length - 1] ^= 1; fs.writeFileSync(f, buf);
    v = await verify(1); ok("one flipped byte in the encrypted PDF detected", v.checks.file_hash_matches === false && !v.verified); fs.writeFileSync(f, orig);
    S.papers[0].encryption_iv = null; v = await verify(1); ok("encryption marker removed detected", !v.verified); reset(); }
  console.log("\n== Attack 8: HOD identity swapped ==");
  { S.reviews.find(r => r.paper_id === 1).reviewer_id = 2; v = await verify(1); ok("reviewer swapped detected", !v.verified, JSON.stringify(v.checks)); reset(); }
  console.log("\n== Tampered paper cannot be approved ==");
  { S.papers.find(x => x.paper_id === 2).total_marks = 5; const r = await review(2, "Approved"); ok("review blocked after details changed", !r.ok, JSON.stringify(r)); reset(); }

  console.log("\n== Real blockchain (smart contract) ==");
  {
    v = await verify(1);
    ok("approved paper is confirmed by the blockchain", v.checks.blockchain_matches === true, JSON.stringify(v.checks));
    ok("blockchain holds Submitted then Approved", fakeChain.store[1].map(r => r.action).join() === "Submitted,Approved");
    ok("receipts (tx hash + block) are kept", v.blockchain.receipts.length === 2);

    // Strongest attacker: has the database AND the secret key, so he can build valid sealed blocks and signatures
    const fake = c.generateRsaKeyPair();
    S.keys.push({ key_id: 97, user_id: 3, public_key: fake.publicKey, private_key_encrypted: null, is_active: 1 });
    const p2 = S.papers.find(x => x.paper_id === 2);
    const qh = await sec.questionsHash(conn, 2);
    const sig = c.signHash(`${p2.paper_hash}:2:Approved:${qh}`, fake.privateKey);
    await sec.recordOnLedger(conn, 2, p2.paper_hash, 3, "Paper", sec.keyFingerprint(fake.privateKey), "Approved");
    p2.status = "Approved";
    S.reviews.push({ review_id: 60, paper_id: 2, reviewer_id: 3, decision: "Approved", signature: sig });
    v = await verify(2);
    ok("   (the local ledger alone is fooled: chain, signature and status all look fine)",
       v.checks.ledger_chain_intact && v.checks.hod_signature_valid && v.checks.status_matches_ledger, JSON.stringify(v.checks));
    ok("forged approval is still caught by the blockchain", v.checks.blockchain_matches === false && !v.verified);
    ok("public verify does not say Authentic", (await sec.publicVerify(p2.paper_hash, 2, "x")).result !== "Authentic");
    reset();

    // attacker removes the local Approved block, the anchor and sets the paper back to Pending
    S.blocks = S.blocks.filter(b => !(b.reference_id === 1 && b.action === "Approved"));
    fs.unlinkSync(process.env.ANCHOR_FILE);
    S.papers[0].status = "Pending";
    v = await verify(1);
    ok("undoing an approval (block + anchor removed) is caught by the blockchain", v.checks.blockchain_matches === false && !v.verified, JSON.stringify(v.checks));
    reset();

    // the contract refuses a second decision
    let refused = false;
    try { await sec.recordReview(conn, S.papers[0], "Rejected", 3); } catch (e) { refused = /Blockchain write failed/.test(e.message); }
    ok("a second decision is refused by the contract", refused);
    reset();

    // blockchain switched off
    fakeChain.down = true;
    v = await verify(1);
    ok("blockchain down: paper is not reported as verified", !v.verified && v.chain_down === true);
    ok("blockchain down: public verify says Unavailable, not Tampered", (await sec.publicVerify(S.papers[0].paper_hash, 1, "x")).result === "Unavailable");
    ok("blockchain down: HOD review is blocked", !(await sec.checkBeforeReview(conn, S.papers.find(x => x.paper_id === 2), "Approved")).ok);
    let failed = false;
    try { await newPaper(10); } catch (e) { failed = /Blockchain write failed/.test(e.message); }
    ok("blockchain down: a new submission fails", failed);
    ok("   and leaves no ledger block behind", !S.blocks.some(b => b.reference_id === 10));
    fakeChain.down = false;
    reset();

    // paper submitted while the blockchain layer was off
    fakeChain.enabled = false; await newPaper(20); fakeChain.enabled = true;
    fakeChain.first = S.blocks[S.blocks.length - 1].tx_id;
    const old = await sec.checkBeforeReview(conn, S.papers.find(x => x.paper_id === 20), "Approved");
    ok("paper from before the blockchain cannot be approved", !old.ok && /before the blockchain/.test(old.message), JSON.stringify(old));
    fakeChain.first = 0;
    reset();
  }

  console.log("\n== Blocks made before pack 7 (plain SHA-256) still verify ==");
  {
    const sha = c.sha256, rows = []; let prev = "0".repeat(64);
    for (let i = 1; i <= 3; i++) {
      const b = { tx_id: i, document_type: "Paper", reference_id: i, document_hash: sha("doc" + i), block_number: i, submitted_by: 2 };
      b.tx_hash = sha(`${prev}|${b.document_type}|${b.reference_id}|${b.document_hash}|${b.block_number}|${b.submitted_by}`);
      prev = b.tx_hash; rows.push(b);
    }
    ok("old plain blocks verify", sec.checkChainRows(rows).intact);
    const nb = { tx_id: 4, document_type: "Paper", reference_id: 9, document_hash: "d".repeat(64), block_number: 4, submitted_by: 2, signer_key_fp: "c".repeat(64), action: "Submitted" };
    nb.tx_hash = sec.sealHash(rows[2].tx_hash, nb);
    ok("sealed block on top of old blocks verifies", sec.checkChainRows([...rows, nb]).intact);
    const bad = rows.map(r => ({ ...r })); bad[1].document_hash = "0".repeat(64);
    ok("editing an old block is still caught", !sec.checkChainRows([...bad, nb]).intact);
  }
  console.log(`\nResult: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
