// Paper security: SHA-256 fingerprint, RSA signatures, AES-256 encryption at rest,
// a sealed hash-chain ledger, an audit log and public verification.
//
// Pack 7 hardening (what changed and why):
//  1. Ledger blocks are sealed with HMAC (a secret key). Editing the database is not
//     enough to rebuild the chain, because the secret is in .env, not in the database.
//  2. Every block stores the fingerprint of the key that signed it and the action
//     (Submitted / Approved / Rejected). A fake key put into user_keys no longer works.
//  3. The faculty signature also covers the paper details (course, semester, type, marks).
//  5. (pack 8) Every submission and decision is also written to a smart contract on a real
//     blockchain. The contract enforces the workflow and nobody can edit its records.
//  4. An anchor file outside the database remembers the newest block, so deleting the
//     last blocks or rewriting the end of the chain is detected.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const c = require("../utils/crypto");
const chain = require("./chainService");   // the real blockchain (smart contract), optional

const NETWORK = "LocalHashChain";
const GENESIS = "0".repeat(64);
const SEAL = "s2:";   // new blocks start with this; older blocks are plain SHA-256
const ANCHOR_FILE = process.env.ANCHOR_FILE || path.join(__dirname, "..", "anchors", "ledger_anchor.json");

// ---------- key handling ----------
let cachedMaster = null;
const cachedSub = new Map();

function masterKey() {
    if (cachedMaster) return cachedMaster;
    const s = process.env.KEY_SECRET;
    if (!s || s.length < 32) throw new Error("KEY_SECRET is missing or too short in .env (use at least 32 characters)");
    cachedMaster = crypto.scryptSync(s, "exam-system-key-wrap", 32);
    return cachedMaster;
}

// A separate key for each job, so one key is never used for two different things
function subKey(label) {
    if (!cachedSub.has(label)) {
        cachedSub.set(label, crypto.createHmac("sha256", masterKey()).update(label).digest());
    }
    return cachedSub.get(label);
}

const encryptPrivateKey = (pem) =>
    c.aesEncrypt(Buffer.from(pem), masterKey()).encrypted.toString("base64");
const decryptPrivateKey = (b64) =>
    c.aesDecrypt(Buffer.from(b64, "base64"), masterKey()).toString();

// Each paper file gets its own AES key, derived from the master key and the paper's hash
const paperKey = (paperHash) =>
    crypto.createHmac("sha256", masterKey()).update("paper-file:" + paperHash).digest();

// Fingerprint of a public key (works for a public key or a private key in PEM)
const keyFingerprint = (pem) =>
    c.sha256(crypto.createPublicKey(pem).export({ type: "spki", format: "der" }));

async function getSigningKey(conn, userId) {
    const [rows] = await conn.query(
        `SELECT private_key_encrypted FROM user_keys
         WHERE user_id = ? AND is_active = 1 AND private_key_encrypted IS NOT NULL
         ORDER BY key_id DESC LIMIT 1`, [userId]);
    if (rows.length > 0) return decryptPrivateKey(rows[0].private_key_encrypted);

    const { publicKey, privateKey } = c.generateRsaKeyPair();
    await conn.query(
        `INSERT INTO user_keys (user_id, public_key, private_key_encrypted, key_fingerprint, is_active)
         VALUES (?, ?, ?, ?, 1)`,
        [userId, publicKey, encryptPrivateKey(privateKey), keyFingerprint(publicKey)]);
    return privateKey;
}

// Does any of these public keys verify the signature?
// If pinnedFp is given, ONLY the key with that fingerprint is accepted.
function anyKeyVerifies(publicKeys, message, signature, pinnedFp) {
    if (!signature) return false;
    return publicKeys.some(pem => {
        try {
            if (pinnedFp && keyFingerprint(pem) !== pinnedFp) return false;
            return c.verifySignature(message, signature, pem);
        } catch { return false; }
    });
}

async function verifyWithUserKeys(conn, userId, message, signature, pinnedFp) {
    if (!signature) return false;
    const [keys] = await conn.query("SELECT public_key FROM user_keys WHERE user_id = ?", [userId]);
    return anyKeyVerifies(keys.map(k => k.public_key), message, signature, pinnedFp);
}

// ---------- what the signatures cover ----------
// Questions, marks and CLO mapping
async function questionsHash(conn, paperId) {
    const [rows] = await conn.query(
        `SELECT pq.question_no, pq.question_text, pq.marks, c.clo_code
         FROM paper_questions pq
         LEFT JOIN paper_question_clos pqc ON pqc.question_id = pq.question_id
         LEFT JOIN clos c ON c.clo_id = pqc.clo_id
         WHERE pq.paper_id = ? ORDER BY pq.question_no, c.clo_code`, [paperId]);
    return c.sha256(JSON.stringify(rows.map(r =>
        [Number(r.question_no), String(r.question_text), Number(r.marks), r.clo_code || null])));
}

// Paper details: faculty, course, semester, exam type, marks
async function metaHash(conn, paperId) {
    const [rows] = await conn.query(
        `SELECT faculty_id, course_id, semester_id, course_code, course_name, exam_type, total_marks
         FROM faculty_exam_papers WHERE paper_id = ?`, [paperId]);
    if (rows.length === 0) return c.sha256("no-paper");
    const p = rows[0];
    return c.sha256(JSON.stringify([
        Number(p.faculty_id), Number(p.course_id), Number(p.semester_id),
        String(p.course_code), String(p.course_name), String(p.exam_type), Number(p.total_marks)]));
}

// v2 = hash|questions|details   v1 = hash|questions   v0 = hash only (oldest papers)
const facultyMessage = (paperHash, qHash, mHash) =>
    mHash ? `${paperHash}|${qHash}|${mHash}` : (qHash ? `${paperHash}|${qHash}` : paperHash);
const reviewMessage = (hash, paperId, decision, qHash) =>
    qHash ? `${hash}:${paperId}:${decision}:${qHash}` : `${hash}:${paperId}:${decision}`;

// Which paper-signature format is valid? Returns { valid, level }
async function checkFacultySignature(conn, paper, userId, pinnedFp) {
    const qHash = await questionsHash(conn, paper.paper_id);
    const mHash = await metaHash(conn, paper.paper_id);
    const tries = [
        ["v2", facultyMessage(paper.paper_hash, qHash, mHash)],
        ["v1", facultyMessage(paper.paper_hash, qHash)],
        ["v0", paper.paper_hash],
    ];
    for (const [level, message] of tries) {
        if (await verifyWithUserKeys(conn, userId, message, paper.faculty_signature, pinnedFp)) {
            return { valid: true, level };
        }
    }
    return { valid: false, level: null };
}

// ---------- stored file: read (decrypting if needed) and encrypt ----------
// paper = { file_path, paper_hash, encryption_iv }
function readPaperPlain(paper) {
    const buf = fs.readFileSync(paper.file_path);
    return paper.encryption_iv ? c.aesDecrypt(buf, paperKey(paper.paper_hash)) : buf; // throws if tampered
}

function fileMatchesHash(paper) {
    try {
        return !!paper.file_path && fs.existsSync(paper.file_path) &&
            c.sha256(readPaperPlain(paper)) === paper.paper_hash;
    } catch { return false; }
}

// Encrypts the stored PDF in place and returns the IV (hex) as the "encrypted" marker
function encryptFileInPlace(filePath, paperHash) {
    const plain = fs.readFileSync(filePath);
    if (c.sha256(plain) !== paperHash) throw new Error("File does not match its hash; not encrypting");
    const { encrypted } = c.aesEncrypt(plain, paperKey(paperHash));
    fs.writeFileSync(filePath + ".tmp", encrypted);
    fs.renameSync(filePath + ".tmp", filePath);
    return encrypted.subarray(0, 12).toString("hex");
}

// ---------- sealed hash-chain ledger (blockchain_transactions) ----------
const txt = (v) => (v === null || v === undefined ? "" : String(v));

// New block hash: HMAC with a secret key. Includes who signed (key fingerprint) and what they did.
function sealHash(prev, b) {
    const text = [prev, b.document_type, b.reference_id, b.document_hash, b.block_number,
                  b.submitted_by, b.signer_key_fp, b.action].map(txt).join("|");
    return SEAL + c.hmacSha256(subKey("ledger-seal-v1"), text);
}

// Old block hash (plain SHA-256). Only used to read blocks made before pack 7.
const legacyHash = (prev, b) =>
    c.sha256(`${prev}|${b.document_type}|${b.reference_id}|${b.document_hash}|${b.block_number}|${b.submitted_by}`);

// Checks a list of blocks (oldest first). Pure function, no database needed.
function checkChainRows(rows) {
    let prev = GENESIS, sealedSeen = false, lastBlock = -1;
    for (const r of rows) {
        const sealed = typeof r.tx_hash === "string" && r.tx_hash.startsWith(SEAL);
        // after the first sealed block, a plain block is not allowed (it would be a downgrade)
        if (!sealed && sealedSeen) return { intact: false, checked: rows.length, broken_at_tx_id: r.tx_id };
        if (sealed) sealedSeen = true;
        const expected = sealed ? sealHash(prev, r) : legacyHash(prev, r);
        if (expected !== r.tx_hash || Number(r.block_number) <= lastBlock) {
            return { intact: false, checked: rows.length, broken_at_tx_id: r.tx_id };
        }
        lastBlock = Number(r.block_number);
        prev = r.tx_hash;
    }
    return { intact: true, checked: rows.length, broken_at_tx_id: null };
}

const CHAIN_COLUMNS = `tx_id, tx_hash, document_type, reference_id, document_hash, block_number,
                       submitted_by, signer_key_fp, action`;

async function addChainRecord(conn, paperId, docHash, userId, docType = "Paper", keyFp = null, action = null) {
    const [last] = await conn.query(
        `SELECT tx_hash, block_number FROM blockchain_transactions
         WHERE network = ? ORDER BY tx_id DESC LIMIT 1 FOR UPDATE`, [NETWORK]);
    const prev = last.length ? last[0].tx_hash : GENESIS;
    const block = last.length ? Number(last[0].block_number) + 1 : 1;
    const txHash = sealHash(prev, {
        document_type: docType, reference_id: paperId, document_hash: docHash,
        block_number: block, submitted_by: userId, signer_key_fp: keyFp, action });
    const [r] = await conn.query(
        `INSERT INTO blockchain_transactions
         (tx_hash, document_type, reference_id, document_hash, block_number, network, status,
          submitted_by, signer_key_fp, action, confirmed_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Confirmed', ?, ?, ?, NOW())`,
        [txHash, docType, paperId, docHash, block, NETWORK, userId, keyFp, action]);
    return r.insertId;
}

// Checks the whole chain AND the anchor file
async function verifyChain(conn) {
    const [rows] = await conn.query(
        `SELECT ${CHAIN_COLUMNS} FROM blockchain_transactions WHERE network = ? ORDER BY tx_id`, [NETWORK]);
    const result = checkChainRows(rows);
    if (result.intact) {
        const anchor = await checkAnchor(conn, rows);
        if (!anchor.ok) return { ...result, intact: false, reason: anchor.reason };
    }
    return result;
}

// ---------- anchor file (kept outside the database) ----------
// It remembers the newest ledger block and audit entry, sealed with HMAC.
// If someone deletes the last blocks or rewrites the end of the chain, the anchor no longer matches.
const anchorMac = (body) => c.hmacSha256(subKey("anchor-seal-v1"), JSON.stringify(body));

function readAnchor() {
    if (!fs.existsSync(ANCHOR_FILE)) return null;
    try {
        const { mac, ...body } = JSON.parse(fs.readFileSync(ANCHOR_FILE, "utf8"));
        return (typeof mac === "string" && c.safeEqual(mac, anchorMac(body))) ? body : { bad: true };
    } catch { return { bad: true }; }
}

async function checkAnchor(conn = db, rows = null) {
    const a = readAnchor();
    if (a === null) return { ok: true, status: "none", reason: "No anchor saved yet" };
    if (a.bad) return { ok: false, status: "bad", reason: "The anchor file was changed or damaged" };

    if (a.ledger) {
        let row;
        if (rows) row = rows.find(r => Number(r.tx_id) === a.ledger.tx_id);
        else {
            const [r] = await conn.query(
                "SELECT tx_hash FROM blockchain_transactions WHERE tx_id = ? AND network = ?", [a.ledger.tx_id, NETWORK]);
            row = r[0];
        }
        if (!row || row.tx_hash !== a.ledger.tx_hash) {
            return { ok: false, status: "broken",
                     reason: `Ledger block ${a.ledger.block_number} is missing or was changed (ledger cut or rewritten)` };
        }
    }
    if (a.audit) {
        const [r] = await conn.query("SELECT log_hash FROM audit_logs WHERE log_id = ?", [a.audit.log_id]);
        if (r.length === 0 || r[0].log_hash !== a.audit.log_hash) {
            return { ok: false, status: "broken",
                     reason: `Audit entry ${a.audit.log_id} is missing or was changed (audit log cut or rewritten)` };
        }
    }
    return { ok: true, status: "matches", saved_at: a.saved_at,
             ledger_block: a.ledger ? a.ledger.block_number : null,
             audit_log_id: a.audit ? a.audit.log_id : null };
}

// Moves the anchor forward to the newest block. Never overwrites a problem:
// if the chain or the old anchor is not OK, it does nothing and the alarm stays on.
async function saveAnchor(conn = db) {
    try {
        const [rows] = await conn.query(
            `SELECT ${CHAIN_COLUMNS} FROM blockchain_transactions WHERE network = ? ORDER BY tx_id`, [NETWORK]);
        if (!checkChainRows(rows).intact) return false;
        if (!(await checkAnchor(conn, rows)).ok) return false;
        const [a] = await conn.query(
            "SELECT log_id, log_hash FROM audit_logs WHERE log_hash IS NOT NULL ORDER BY log_id DESC LIMIT 1");
        const last = rows.length ? rows[rows.length - 1] : null;
        const body = {
            ledger: last ? { tx_id: Number(last.tx_id), block_number: Number(last.block_number), tx_hash: last.tx_hash } : null,
            audit: a.length ? { log_id: Number(a[0].log_id), log_hash: a[0].log_hash } : null,
            saved_at: new Date().toISOString(),
        };
        fs.mkdirSync(path.dirname(ANCHOR_FILE), { recursive: true });
        fs.writeFileSync(ANCHOR_FILE + ".tmp", JSON.stringify({ ...body, mac: anchorMac(body) }, null, 2));
        fs.renameSync(ANCHOR_FILE + ".tmp", ANCHOR_FILE);
        return true;
    } catch (e) {
        console.error("Anchor save error:", e.message);   // never block the main action
        return false;
    }
}

// ---------- audit log (audit_logs, hash-chained) ----------
// Runs in a transaction and locks the last row, so two entries written at the same
// moment can never share the same previous hash.
async function auditLog(userId, action, entityType, entityId, details, ip) {
    let conn;
    try {
        conn = await db.getConnection();
        await conn.beginTransaction();
        const [last] = await conn.query(
            "SELECT log_hash FROM audit_logs WHERE log_hash IS NOT NULL ORDER BY log_id DESC LIMIT 1 FOR UPDATE");
        const prev = last.length ? last[0].log_hash : GENESIS;
        const det = String(details || "").slice(0, 500);
        const logHash = c.sha256([prev, userId, action, entityType, entityId, det].join("|"));
        await conn.query(
            `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address, previous_log_hash, log_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId || null, action, entityType, entityId || null, det, ip || null, prev, logHash]);
        await conn.commit();
    } catch (e) {
        if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
        console.error("Audit log error:", e.message);   // never block the main action
    } finally {
        if (conn) conn.release();
    }
}

// ---------- ledger blocks of one paper ----------
// submission = the block written when the faculty submitted (it pins the faculty key)
// review     = the newest Approved/Rejected block (it pins the HOD key and the decision)
async function paperBlocks(conn, paperId) {
    const [rows] = await conn.query(
        `SELECT tx_id, document_hash, submitted_by, signer_key_fp, action FROM blockchain_transactions
         WHERE reference_id = ? AND document_type = 'Paper' AND network = ? ORDER BY tx_id`, [paperId, NETWORK]);
    const reviews = rows.filter(r => r.action === "Approved" || r.action === "Rejected");
    return {
        all: rows,
        submission: rows.find(r => r.action === "Submitted") || null,
        review: reviews.length ? reviews[reviews.length - 1] : null,
    };
}

// Faculty signature of a paper, checked against the key pinned in the ledger (if there is one)
async function facultySignatureStatus(conn, paper, blocks) {
    const sub = blocks.submission;
    const userId = sub ? sub.submitted_by : paper.faculty_id;
    const res = await checkFacultySignature(conn, paper, userId, sub ? sub.signer_key_fp : null);
    // the ledger says who submitted; the paper row must say the same
    if (sub && Number(sub.submitted_by) !== Number(paper.faculty_id)) return { valid: false, level: null, pinned: true };
    return { ...res, pinned: !!sub };
}

const statusClass = (s) =>
    s === "Pending" ? "Pending" : s === "Rejected" ? "Rejected"
    : ["Approved", "Scheduled", "Conducted", "Published"].includes(s) ? "Approved" : null;

// ---------- real blockchain (smart contract) ----------
// Writes one record to the contract, then keeps the receipt (transaction hash + block).
// It runs BEFORE the database commit: if the blockchain refuses or is off, everything rolls back.
async function putOnChain(conn, paperId, docHash, signature, keyFp, action) {
    if (!chain.isEnabled()) return;
    let r;
    try {
        r = await chain.record(paperId, docHash, c.sha256(signature), keyFp, action);
    } catch (e) {
        throw new Error("Blockchain write failed (" + action + "): " + (e.shortMessage || e.message));
    }
    await conn.query(
        `INSERT INTO chain_receipts (paper_id, action, eth_tx_hash, eth_block, contract_address)
         VALUES (?, ?, ?, ?, ?)`, [paperId, action, r.txHash, r.blockNumber, r.contract]);
}

// Compares the local ledger blocks of a paper with the smart contract.
// value: true = matches, false = missing/different, null = not checked (layer off or older paper)
async function chainCheck(p, blocks, reviewSignature) {
    if (!chain.isEnabled()) return { value: null, down: false, records: [] };
    const start = chain.firstTxId();
    const required = blocks.all.filter(b => b.action && Number(b.tx_id) > start);
    if (required.length === 0) return { value: null, down: false, records: [] };   // older than the blockchain layer
    let recs;
    try { recs = await chain.getRecords(p.paper_id); }
    catch (e) { return { value: false, down: true, records: [] }; }

    let ok = true;
    for (const b of required) {
        const sigHash = c.sha256(b.action === "Submitted" ? (p.faculty_signature || "") : (reviewSignature || ""));
        const found = recs.some(r => r.action === b.action && r.docHash === p.paper_hash &&
                                     r.keyFp === b.signer_key_fp && r.sigHash === sigHash);
        if (!found) ok = false;
    }
    // the newest record on the chain tells the real state of the paper
    const state = statusClass(p.status);
    const last = recs.length ? recs[recs.length - 1].action : null;
    if (state !== null && last !== (state === "Pending" ? "Submitted" : state)) ok = false;
    return { value: ok, down: false, records: recs };
}

// ---------- used by the submit route ----------
async function prepareSubmission(facultyId, filePath) {
    const paper_hash = c.sha256File(filePath);
    const key = await getSigningKey(db, facultyId);
    return { paper_hash, faculty_signature: c.signHash(paper_hash, key) };
}

// Called after the paper row exists: encrypts the stored PDF, signs it and records it in the ledger
async function recordSubmission(paperId, facultyId, paperHash) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [rows] = await conn.query("SELECT file_path FROM faculty_exam_papers WHERE paper_id = ?", [paperId]);
        const iv = encryptFileInPlace(rows[0].file_path, paperHash);
        await conn.query("UPDATE faculty_exam_papers SET encryption_iv = ? WHERE paper_id = ?", [iv, paperId]);
        const qHash = await questionsHash(conn, paperId);
        const mHash = await metaHash(conn, paperId);
        const key = await getSigningKey(conn, facultyId);
        const signature = c.signHash(facultyMessage(paperHash, qHash, mHash), key);
        await conn.query("UPDATE faculty_exam_papers SET faculty_signature = ? WHERE paper_id = ?", [signature, paperId]);
        const fp = keyFingerprint(key);
        const txId = await addChainRecord(conn, paperId, paperHash, facultyId, "Paper", fp, "Submitted");
        await conn.query("UPDATE faculty_exam_papers SET blockchain_tx_id = ? WHERE paper_id = ?", [txId, paperId]);
        await putOnChain(conn, paperId, paperHash, signature, fp, "Submitted");   // smart contract
        await conn.commit();
    } catch (e) {
        await conn.rollback();
        throw e;
    } finally {
        conn.release();
    }
    await saveAnchor();
    await auditLog(facultyId, "PAPER_SUBMITTED", "Paper", paperId, "Paper hashed, signed, encrypted and recorded");
}

async function removePaper(paperId) {
    await db.query(`DELETE FROM paper_question_clos WHERE question_id IN
                    (SELECT question_id FROM paper_questions WHERE paper_id = ?)`, [paperId]);
    await db.query("DELETE FROM paper_questions WHERE paper_id = ?", [paperId]);
    await db.query("DELETE FROM faculty_exam_papers WHERE paper_id = ?", [paperId]);
}

// ---------- used by the HOD review route ----------
async function checkBeforeReview(conn, paper, decision) {
    // A paper with no fingerprint cannot be checked, so it can be rejected but never approved
    if (!paper.paper_hash) {
        if (decision === "Rejected") return { ok: true, legacy: true };
        return {
            ok: false,
            message: "This paper has no fingerprint (it was submitted before security was added). Reject it and ask the faculty member to submit it again."
        };
    }
    const [iv] = await conn.query("SELECT encryption_iv FROM faculty_exam_papers WHERE paper_id = ?", [paper.paper_id]);
    const full = { ...paper, encryption_iv: iv.length ? iv[0].encryption_iv : null };
    if (!paper.file_path || !fs.existsSync(paper.file_path)) {
        return { ok: false, message: "Paper file is missing on the server. Review blocked." };
    }
    if (!fileMatchesHash(full)) {
        return { ok: false, message: "Paper file was modified after submission. Review blocked." };
    }
    const blocks = await paperBlocks(conn, paper.paper_id);
    const sig = await facultySignatureStatus(conn, paper, blocks);
    if (!sig.valid) {
        return { ok: false, message: "Faculty signature does not match the paper, its details and its question mapping. Review blocked." };
    }
    const ledger = await verifyChain(conn);
    if (!ledger.intact) {
        return { ok: false, message: "The ledger failed its integrity check. Review blocked." };
    }
    // the smart contract must already hold this paper's submission
    const onChain = await chainCheck(paper, blocks, null);
    if (onChain.down) return { ok: false, message: "The blockchain is not reachable. Review blocked." };
    if (chain.isEnabled() && onChain.value === null) {
        return { ok: false, message: "This paper was submitted before the blockchain was enabled. Reject it and ask the faculty member to submit it again." };
    }
    if (onChain.value === false) {
        return { ok: false, message: "The paper does not match its record on the blockchain. Review blocked." };
    }
    return { ok: true };
}

async function recordReview(conn, paper, decision, reviewerId) {
    if (!paper.paper_hash) return;
    const key = await getSigningKey(conn, reviewerId);
    const qHash = await questionsHash(conn, paper.paper_id);
    const signature = c.signHash(reviewMessage(paper.paper_hash, paper.paper_id, decision, qHash), key);
    await conn.query(
        `UPDATE paper_review_history SET signature = ?
         WHERE paper_id = ? AND reviewer_id = ? ORDER BY review_id DESC LIMIT 1`,
        [signature, paper.paper_id, reviewerId]);
    await conn.query(
        `UPDATE faculty_exam_papers
         SET hod_id = ?, hod_signature = ?, approved_at = IF(? = 'Approved', NOW(), NULL)
         WHERE paper_id = ?`,
        [reviewerId, signature, decision, paper.paper_id]);
    // the decision and the HOD's key fingerprint go into the ledger block...
    const fp = keyFingerprint(key);
    await addChainRecord(conn, paper.paper_id, paper.paper_hash, reviewerId, "Paper", fp, decision);
    // ...and into the smart contract
    await putOnChain(conn, paper.paper_id, paper.paper_hash, signature, fp, decision);
}

// ---------- verify (logged-in users) ----------
async function verifyPaperIntegrity(paperId) {
    const [papers] = await db.query(
        `SELECT paper_id, faculty_id, file_path, paper_hash, faculty_signature, encryption_iv, status
         FROM faculty_exam_papers WHERE paper_id = ?`, [paperId]);
    if (papers.length === 0) return null;
    const p = papers[0];
    if (!p.paper_hash) {
        return { paper_id: p.paper_id, verified: false, legacy: true,
                 message: "Submitted before security was added. No fingerprint or signature exists." };
    }

    const checks = {};
    const warnings = [];
    const blocks = await paperBlocks(db, paperId);
    const qHash = await questionsHash(db, paperId);

    // 1) the stored file
    checks.file_hash_matches = fileMatchesHash(p);
    checks.file_encrypted = !!p.encryption_iv;

    // 2) the faculty signature (key pinned in the ledger for papers submitted after pack 7)
    const fac = await facultySignatureStatus(db, p, blocks);
    checks.faculty_signature_valid = fac.valid;
    checks.questions_bound_to_signature = fac.valid ? (fac.level === "v0" ? null : true) : null;
    checks.details_bound_to_signature = fac.valid ? (fac.level === "v2" ? true : null) : null;   // null = older paper
    if (!blocks.submission) warnings.push("Submitted before key pinning: the faculty key is not fixed in the ledger.");

    // 3) the HOD decision
    const [reviews] = await db.query(
        `SELECT reviewer_id, decision, signature FROM paper_review_history
         WHERE paper_id = ? ORDER BY review_id DESC LIMIT 1`, [paperId]);
    if (blocks.review) {
        // the decision and the HOD come from the ledger, which cannot be edited
        const dec = blocks.review.action;
        const same = reviews.length > 0 &&
            Number(reviews[0].reviewer_id) === Number(blocks.review.submitted_by) && reviews[0].decision === dec;
        checks.hod_signature_valid = same && await verifyWithUserKeys(db, blocks.review.submitted_by,
            reviewMessage(p.paper_hash, p.paper_id, dec, qHash), reviews[0].signature, blocks.review.signer_key_fp);
    } else if (reviews.length === 0) {
        // An Approved or Rejected paper must have a signed decision on record
        checks.hod_signature_valid = ["Approved", "Rejected", "Scheduled"].includes(p.status) ? false : null;
    } else {
        // reviewed before pack 7: no ledger block with the decision
        const old1 = await verifyWithUserKeys(db, reviews[0].reviewer_id,
            reviewMessage(p.paper_hash, p.paper_id, reviews[0].decision, qHash), reviews[0].signature, null);
        const old0 = old1 || await verifyWithUserKeys(db, reviews[0].reviewer_id,
            reviewMessage(p.paper_hash, p.paper_id, reviews[0].decision, null), reviews[0].signature, null);
        checks.hod_signature_valid = old0;
        warnings.push("Reviewed before key pinning: the HOD decision is not recorded in the ledger.");
    }

    // The paper's status must match the decision the HOD signed
    const signedDecision = reviews.length > 0 ? reviews[0].decision : null;
    const expectedDecision = p.status === "Rejected" ? "Rejected"
        : (["Approved", "Scheduled"].includes(p.status) ? "Approved" : null);
    checks.status_matches_signed_decision = expectedDecision === null ? null : signedDecision === expectedDecision;

    // ...and it must match what the ledger says (Submitted = Pending, or the last decision)
    const ledgerState = blocks.review ? blocks.review.action : (blocks.submission ? "Pending" : null);
    const nowState = statusClass(p.status);
    checks.status_matches_ledger = (ledgerState === null || nowState === null) ? null : ledgerState === nowState;

    // 4) the ledger
    checks.ledger_record_present = blocks.all.length > 0;
    checks.ledger_hash_matches = blocks.all.length > 0 && blocks.all.every(l => l.document_hash === p.paper_hash);

    const ledger = await verifyChain(db);
    checks.ledger_chain_intact = ledger.intact;

    // 5) the smart contract (real blockchain)
    const onChain = await chainCheck(p, blocks, reviews.length ? reviews[0].signature : null);
    checks.blockchain_matches = onChain.value;
    if (onChain.down) warnings.push("The blockchain is not reachable.");
    let receipts = [];
    if (chain.isEnabled()) {
        [receipts] = await db.query(
            "SELECT action, eth_tx_hash, eth_block FROM chain_receipts WHERE paper_id = ? ORDER BY receipt_id", [paperId]);
    }

    const verified = Object.values(checks).every(v => v === true || v === null);
    return {
        paper_id: p.paper_id, status: p.status, encrypted: !!p.encryption_iv, verified, checks, warnings,
        chain: ledger, chain_down: onChain.down,
        blockchain: { enabled: chain.isEnabled(), contract: chain.contractAddress(), records: onChain.records, receipts },
    };
}

// ---------- public verification (no login) ----------
// Takes the SHA-256 of an uploaded document and an optional paper id as reference
async function publicVerify(hash, reference, ip) {
    const ref = reference !== undefined && reference !== null && /^\d{1,9}$/.test(String(reference).trim())
        ? Number(reference) : null;
    let result = "Not Found", docType = "Unknown", info = {};

    const [rows] = await db.query(
        `SELECT document_type, reference_id, block_number, created_at FROM blockchain_transactions
         WHERE document_hash = ? AND network = ? ORDER BY tx_id ASC LIMIT 1`, [hash, NETWORK]);
    if (rows.length > 0) {
        docType = rows[0].document_type;
        const ledger = await verifyChain(db);
        if (ledger.intact) {
            result = "Authentic";
            info = { recorded_at: rows[0].created_at, block_number: Number(rows[0].block_number) };
            // Authentic means: unchanged AND approved by the HOD
            if (docType === "Paper") {
                const [p] = await db.query(
                    "SELECT status FROM faculty_exam_papers WHERE paper_id = ?", [rows[0].reference_id]);
                info.paper_status = p.length > 0 ? p[0].status : "Unknown";
                if (info.paper_status !== "Approved") {
                    result = "Not Approved";
                    info.reason = "The paper is unchanged, but it is not approved (status: " + info.paper_status + ")";
                } else {
                    // An approval only counts if the signed decision and the stored file also check out
                    const integrity = await verifyPaperIntegrity(rows[0].reference_id);
                    if (!integrity || !integrity.verified) {
                        result = integrity && integrity.chain_down ? "Unavailable" : "Tampered";
                        info.reason = integrity && integrity.chain_down
                            ? "The blockchain could not be reached, so the approval could not be confirmed"
                            : "The approval record failed its security check";
                    }
                }
            }
        } else {
            result = "Tampered";
            info = { reason: "The ledger failed its integrity check" };
        }
    } else if (ref !== null) {
        const [p] = await db.query("SELECT paper_hash FROM faculty_exam_papers WHERE paper_id = ?", [ref]);
        if (p.length > 0 && p[0].paper_hash && p[0].paper_hash !== hash) {
            result = "Tampered";
            docType = "Paper";
            info = { reason: "The document does not match the recorded fingerprint" };
        }
    }

    await db.query(
        `INSERT INTO verification_logs (document_type, reference_code, uploaded_document_hash, result, requester_ip)
         VALUES (?, ?, ?, ?, ?)`,
        [docType, ref === null ? null : String(ref), hash, result, ip || null]);
    return { result, document_type: docType, verified_at: new Date().toISOString(), ...info };
}

module.exports = {
    prepareSubmission, recordSubmission, removePaper,
    checkBeforeReview, recordReview,
    verifyPaperIntegrity, verifyChain,
    readPaperPlain, fileMatchesHash, encryptFileInPlace,
    auditLog, publicVerify, questionsHash,
    recordOnLedger: addChainRecord, getSigningKey,
    // pack 7
    saveAnchor, checkAnchor, checkChainRows, sealHash, keyFingerprint, anyKeyVerifies,
};
