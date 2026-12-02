// Paper security: SHA-256 fingerprint, RSA signatures, AES-256 encryption at rest,
// a hash-chain ledger, an audit log and public verification.
// Uses the columns that already exist in your database (no schema change).
const crypto = require("crypto");
const fs = require("fs");
const db = require("../config/db");
const c = require("../utils/crypto");

const NETWORK = "LocalHashChain";
const GENESIS = "0".repeat(64);

// ---------- key handling ----------
function masterKey() {
    const s = process.env.KEY_SECRET;
    if (!s || s.length < 16) throw new Error("KEY_SECRET is missing or too short in .env");
    return crypto.scryptSync(s, "exam-system-key-wrap", 32);
}
const encryptPrivateKey = (pem) =>
    c.aesEncrypt(Buffer.from(pem), masterKey()).encrypted.toString("base64");
const decryptPrivateKey = (b64) =>
    c.aesDecrypt(Buffer.from(b64, "base64"), masterKey()).toString();

// Each paper file gets its own AES key, derived from the master key and the paper's hash
const paperKey = (paperHash) =>
    crypto.createHmac("sha256", masterKey()).update("paper-file:" + paperHash).digest();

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
        [userId, publicKey, encryptPrivateKey(privateKey), c.sha256(publicKey)]);
    return privateKey;
}

async function verifyWithUserKeys(conn, userId, message, signature) {
    if (!signature) return false;
    const [keys] = await conn.query("SELECT public_key FROM user_keys WHERE user_id = ?", [userId]);
    return keys.some(k => {
        try { return c.verifySignature(message, signature, k.public_key); } catch { return false; }
    });
}

// ---------- question list binding ----------
// The signature also covers the questions, marks and CLO mapping, so editing them
// in the database after submission is detected (not only edits to the PDF).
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

const facultyMessage = (paperHash, qHash) => `${paperHash}|${qHash}`;
const reviewMessage = (hash, paperId, decision, qHash) =>
    qHash ? `${hash}:${paperId}:${decision}:${qHash}` : `${hash}:${paperId}:${decision}`;

// Checks a signature over the new message (with questions) first, then the older format.
// Returns { valid, bound }  bound = the signature also covers the question list
async function verifyDual(conn, userId, newMsg, oldMsg, signature) {
    if (await verifyWithUserKeys(conn, userId, newMsg, signature)) return { valid: true, bound: true };
    if (await verifyWithUserKeys(conn, userId, oldMsg, signature)) return { valid: true, bound: false };
    return { valid: false, bound: false };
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

// ---------- hash-chain ledger (blockchain_transactions) ----------
// The document type is part of the hash. Papers use "Paper", attendance uses "Attendance".
const chainHash = (prev, docType, ref, docHash, block, by) =>
    c.sha256(`${prev}|${docType}|${ref}|${docHash}|${block}|${by}`);

async function addChainRecord(conn, paperId, docHash, userId, docType = "Paper") {
    const [last] = await conn.query(
        `SELECT tx_hash, block_number FROM blockchain_transactions
         WHERE network = ? ORDER BY tx_id DESC LIMIT 1 FOR UPDATE`, [NETWORK]);
    const prev = last.length ? last[0].tx_hash : GENESIS;
    const block = last.length ? Number(last[0].block_number) + 1 : 1;
    const txHash = chainHash(prev, docType, paperId, docHash, block, userId);
    const [r] = await conn.query(
        `INSERT INTO blockchain_transactions
         (tx_hash, document_type, reference_id, document_hash, block_number, network, status, submitted_by, confirmed_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Confirmed', ?, NOW())`,
        [txHash, docType, paperId, docHash, block, NETWORK, userId]);
    return r.insertId;
}

async function verifyChain(conn) {
    const [rows] = await conn.query(
        `SELECT tx_id, tx_hash, document_type, reference_id, document_hash, block_number, submitted_by
         FROM blockchain_transactions WHERE network = ? ORDER BY tx_id`, [NETWORK]);
    let prev = GENESIS;
    for (const r of rows) {
        const expected = chainHash(prev, r.document_type, r.reference_id, r.document_hash, r.block_number, r.submitted_by);
        if (expected !== r.tx_hash) return { intact: false, checked: rows.length, broken_at_tx_id: r.tx_id };
        prev = r.tx_hash;
    }
    return { intact: true, checked: rows.length, broken_at_tx_id: null };
}

// ---------- audit log (audit_logs, hash-chained) ----------
// [hardening] audit writer: runs in a transaction and locks the last row, so two
// log entries written at the same moment can never share the same previous hash.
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

// ---------- used by the submit route ----------
async function prepareSubmission(facultyId, filePath) {
    const paper_hash = c.sha256File(filePath);
    const key = await getSigningKey(db, facultyId);
    return { paper_hash, faculty_signature: c.signHash(paper_hash, key) };
}

// Called after the paper row exists: encrypts the stored PDF and records it in the ledger
async function recordSubmission(paperId, facultyId, paperHash) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [rows] = await conn.query("SELECT file_path FROM faculty_exam_papers WHERE paper_id = ?", [paperId]);
        const iv = encryptFileInPlace(rows[0].file_path, paperHash);
        await conn.query("UPDATE faculty_exam_papers SET encryption_iv = ? WHERE paper_id = ?", [iv, paperId]);
        const qHash = await questionsHash(conn, paperId);
        const key = await getSigningKey(conn, facultyId);
        const signature = c.signHash(facultyMessage(paperHash, qHash), key);
        await conn.query("UPDATE faculty_exam_papers SET faculty_signature = ? WHERE paper_id = ?", [signature, paperId]);
        const txId = await addChainRecord(conn, paperId, paperHash, facultyId);
        await conn.query("UPDATE faculty_exam_papers SET blockchain_tx_id = ? WHERE paper_id = ?", [txId, paperId]);
        await conn.commit();
        await auditLog(facultyId, "PAPER_SUBMITTED", "Paper", paperId, "Paper hashed, signed, encrypted and recorded");
    } catch (e) {
        await conn.rollback();
        throw e;
    } finally {
        conn.release();
    }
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
    const qHash = await questionsHash(conn, paper.paper_id);
    const sig = await verifyDual(conn, paper.faculty_id, facultyMessage(paper.paper_hash, qHash),
        paper.paper_hash, paper.faculty_signature);
    if (!sig.valid) {
        return { ok: false, message: "Faculty signature does not match the paper and its question mapping. Review blocked." };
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
    await addChainRecord(conn, paper.paper_id, paper.paper_hash, reviewerId);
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
    checks.file_hash_matches = fileMatchesHash(p);
    const qHash = await questionsHash(db, paperId);
    const fac = await verifyDual(db, p.faculty_id, facultyMessage(p.paper_hash, qHash), p.paper_hash, p.faculty_signature);
    checks.faculty_signature_valid = fac.valid;
    checks.questions_bound_to_signature = fac.valid ? (fac.bound ? true : null) : null;   // null = older paper, not covered

    const [reviews] = await db.query(
        `SELECT reviewer_id, decision, signature FROM paper_review_history
         WHERE paper_id = ? ORDER BY review_id DESC LIMIT 1`, [paperId]);
    if (reviews.length === 0) {
        // An Approved or Rejected paper must have a signed decision on record
        checks.hod_signature_valid = ["Approved", "Rejected", "Scheduled"].includes(p.status) ? false : null;
    } else {
        const hod = await verifyDual(db, reviews[0].reviewer_id,
            reviewMessage(p.paper_hash, p.paper_id, reviews[0].decision, qHash),
            reviewMessage(p.paper_hash, p.paper_id, reviews[0].decision, null), reviews[0].signature);
        checks.hod_signature_valid = hod.valid;
    }

    // The paper's status must match the decision the HOD signed
    const signedDecision = reviews.length > 0 ? reviews[0].decision : null;
    const expectedDecision = p.status === "Rejected" ? "Rejected"
        : (["Approved", "Scheduled"].includes(p.status) ? "Approved" : null);
    checks.status_matches_signed_decision = expectedDecision === null ? null : signedDecision === expectedDecision;

    const [ledger] = await db.query(
        `SELECT document_hash FROM blockchain_transactions
         WHERE reference_id = ? AND document_type = 'Paper' AND network = ?`, [paperId, NETWORK]);
    checks.ledger_record_present = ledger.length > 0;
    checks.ledger_hash_matches = ledger.length > 0 && ledger.every(l => l.document_hash === p.paper_hash);

    const chain = await verifyChain(db);
    checks.ledger_chain_intact = chain.intact;

    const verified = Object.values(checks).every(v => v === true || v === null);
    return { paper_id: p.paper_id, status: p.status, encrypted: !!p.encryption_iv, verified, checks, chain };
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
        const chain = await verifyChain(db);
        if (chain.intact) {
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
                        result = "Tampered";
                        info.reason = "The approval record failed its security check";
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
    recordOnLedger: addChainRecord,
    decryptPrivateKey,
};
