// Public verification of marksheets: by verification code (QR) or by uploaded PDF.
const db = require("../config/db");
const security = require("./securityService");

const CODE_RE = /^MS-[0-9A-F]{16}$/;
const mask = (name = "") => name.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + ".").join(" ");
const maskReg = (r) => (r ? "*".repeat(Math.max(0, String(r).length - 3)) + String(r).slice(-3) : null);

async function log(type, code, hash, result, ip) {
    try {
        await db.query(
            `INSERT INTO verification_logs (document_type, reference_code, uploaded_document_hash, result, requester_ip)
             VALUES (?, ?, ?, ?, ?)`, [type, code ? String(code).slice(0, 64) : null, hash || null, result, ip || null]);
    } catch (e) { console.error("Verification log error:", e.message); }
}

async function loadMarksheet(where, param) {
    const [rows] = await db.query(
        `SELECT m.marksheet_id, m.student_id, m.semester_id, m.verification_code, m.document_hash, m.issued_at,
                m.blockchain_tx_id, u.full_name, u.registration_no, s.semester_name, g.gpa, g.cgpa
         FROM marksheets m JOIN users u ON u.user_id = m.student_id JOIN semesters s ON s.semester_id = m.semester_id
         LEFT JOIN student_gpa g ON g.student_id = m.student_id AND g.semester_id = m.semester_id
         WHERE ${where}`, [param]);
    return rows[0] || null;
}

async function ledgerBlock(m, hash) {
    const [b] = await db.query(
        `SELECT tx_id, block_number, tx_hash, created_at FROM blockchain_transactions
         WHERE document_type = 'Marksheet' AND reference_id = ? AND document_hash = ? ORDER BY tx_id LIMIT 1`,
        [m.marksheet_id, hash]);
    return b[0] || null;
}

const card = (m, block) => ({
    document_type: "Marksheet",
    student_name: mask(m.full_name), registration_no: maskReg(m.registration_no),
    semester: m.semester_name, gpa: m.gpa === null ? null : Number(m.gpa), cgpa: m.cgpa === null ? null : Number(m.cgpa),
    issued_at: m.issued_at, verification_code: m.verification_code,
    block: block ? { block_number: Number(block.block_number), tx_hash: block.tx_hash, recorded_at: block.created_at } : null,
});

// by code (QR): the current marksheet record must be on an intact ledger
async function lookupByCode(code, ip) {
    const c = String(code || "").trim().toUpperCase();
    const m = CODE_RE.test(c) ? await loadMarksheet("m.verification_code = ?", c) : null;
    if (!m) {
        await log("Marksheet", c, null, "Not Found", ip);
        return { status: "Not Found", document_type: "Marksheet", message: "No marksheet matches this code." };
    }
    const block = await ledgerBlock(m, m.document_hash);
    const chain = await security.verifyChain(db);
    const ok = !!block && chain.intact;
    await log("Marksheet", c, m.document_hash, ok ? "Authentic" : "Tampered", ip);
    return ok
        ? { status: "Authentic", ...card(m, block), message: "This marksheet was issued by the university and is recorded on the ledger." }
        : { status: "Tampered", document_type: "Marksheet", verification_code: c, message: "The ledger record for this marksheet failed its integrity check." };
}

// text of an uploaded PDF that may hold the code (raw, plus UTF-16 hex strings of the Info dictionary)
function findCode(buf) {
    const raw = buf.toString("latin1");
    let m = raw.match(/MS-[0-9A-F]{16}/);
    if (m) return m[0];
    for (const h of raw.matchAll(/<feff([0-9a-f]+)>/gi)) {
        try {
            const t = Buffer.from(h[1], "hex").swap16().toString("utf16le");
            m = t.match(/MS-[0-9A-F]{16}/);
            if (m) return m[0];
        } catch (_) { /* ignore */ }
    }
    return null;
}

// returns a result object if the upload is (or claims to be) a marksheet, otherwise null
async function verifyMarksheetUpload(buf, hash, reference, ip) {
    const [bc] = await db.query(
        `SELECT reference_id FROM blockchain_transactions WHERE document_type = 'Marksheet' AND document_hash = ? ORDER BY tx_id LIMIT 1`, [hash]);
    let m = null;
    if (bc.length) m = await loadMarksheet("m.marksheet_id = ?", bc[0].reference_id);
    if (m) {
        const block = await ledgerBlock(m, hash);
        const chain = await security.verifyChain(db);
        const ok = !!block && chain.intact;
        await log("Marksheet", m.verification_code, hash, ok ? "Authentic" : "Tampered", ip);
        const out = { result: ok ? "Authentic" : "Tampered", ...card(m, block), verified_at: new Date().toISOString() };
        if (ok && m.document_hash !== hash) out.note = "This is an earlier version; the marksheet was re-issued later. Check the code for the current one.";
        if (!ok) out.reason = "The ledger failed its integrity check";
        return out;
    }
    const ref = reference ? String(reference).trim().toUpperCase() : null;
    const code = (ref && CODE_RE.test(ref) ? ref : null) || findCode(buf);
    const claimed = code ? await loadMarksheet("m.verification_code = ?", code) : null;
    if (claimed) {
        await log("Marksheet", code, hash, "Tampered", ip);
        return { result: "Tampered", document_type: "Marksheet", verification_code: code, verified_at: new Date().toISOString(),
                 reason: "This document claims to be a university marksheet, but it does not match the fingerprint recorded on the ledger." };
    }
    return null;
}

module.exports = { lookupByCode, verifyMarksheetUpload };
