// Health check of the hash, signature, encryption and ledger on YOUR real data. Read only: it changes nothing.
//   node scripts/cryptoAudit.js
require("dotenv").config();
const fs = require("fs");
const db = require("../config/db");
const c = require("../utils/crypto");
const sec = require("../services/securityService");

let problems = 0;
const say = (ok, text) => { if (!ok) problems++; console.log((ok ? "  OK    " : "  FAIL  ") + text); };
const note = (text) => console.log("  note  " + text);

(async () => {
    console.log("1. The building blocks (no database needed)");
    const known = c.sha256("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
    say(known, "SHA-256 gives the standard answer for the text 'abc'");
    const { encrypted, key } = c.aesEncrypt(Buffer.from("exam paper"));
    say(c.aesDecrypt(encrypted, key).toString() === "exam paper", "AES-256-GCM encrypts and decrypts correctly");
    const flipped = Buffer.from(encrypted); flipped[flipped.length - 1] ^= 1;
    let refused = false; try { c.aesDecrypt(flipped, key); } catch (e) { refused = true; }
    say(refused, "changing one byte of an encrypted file makes decryption fail");
    const kp = c.generateRsaKeyPair(), msg = c.sha256("m1");
    const sig = c.signHash(msg, kp.privateKey);
    say(c.verifySignature(msg, sig, kp.publicKey) && !c.verifySignature(c.sha256("m2"), sig, kp.publicKey),
        "RSA signature verifies for its own message and fails for any other");

    console.log("\n2. The signing keys stored in the database");
    const [keys] = await db.query("SELECT key_id, user_id, public_key, private_key_encrypted, key_fingerprint, is_active FROM user_keys ORDER BY key_id");
    for (const k of keys) {
        let unlock = false, pair = false;
        try {
            const priv = sec.decryptPrivateKey(k.private_key_encrypted);
            const h = c.sha256("probe" + k.key_id);
            unlock = true; pair = c.verifySignature(h, c.signHash(h, priv), k.public_key);
        } catch (e) { /* stays false */ }
        say(unlock && pair && c.sha256(k.public_key) === k.key_fingerprint,
            "key " + k.key_id + " (user " + k.user_id + "): private key opens with KEY_SECRET, matches its public key and fingerprint");
    }
    if (keys.length === 0) note("no signing keys yet");

    console.log("\n3. Every paper");
    const [papers] = await db.query("SELECT paper_id, status, file_path, paper_hash, encryption_iv FROM faculty_exam_papers ORDER BY paper_id");
    let protectedCount = 0, legacy = [], unbound = [], failed = [];
    for (const p of papers) {
        const r = await sec.verifyPaperIntegrity(p.paper_id);
        if (r.legacy) { legacy.push(p.paper_id); continue; }
        const stored = p.file_path && fs.existsSync(p.file_path) ? fs.readFileSync(p.file_path) : null;
        const encrypted = stored ? stored.subarray(0, 5).toString() !== "%PDF-" : false;
        let opens = false;
        try { opens = c.sha256(sec.readPaperPlain(p)) === p.paper_hash; } catch (e) { /* stays false */ }
        const good = r.verified && encrypted && opens;
        if (good) protectedCount++; else failed.push(p.paper_id);
        if (r.checks.questions_bound_to_signature === null) unbound.push(p.paper_id);
        say(good, "paper " + p.paper_id + " (" + p.status + "): fingerprint, signatures, ledger, encryption" + (good ? "" : "  -> " + JSON.stringify(r.checks)));
    }
    if (legacy.length) note("papers with NO fingerprint, signature or encryption (submitted before security existed): " + legacy.join(", "));
    if (unbound.length) note("papers whose signature does not cover the questions and CLO mapping (older format): " + unbound.join(", "));

    console.log("\n4. The ledger and the audit trail");
    const ledger = await sec.verifyChain(db);
    say(ledger.intact, "ledger chain: " + ledger.checked + " blocks" + (ledger.intact ? "" : ", broken at block " + ledger.broken_at_tx_id));
    if (typeof sec.verifyAuditChain === "function") {
        const audit = await sec.verifyAuditChain(db);
        say(audit.intact, "audit trail: " + audit.checked + " entries" + (audit.intact ? "" : ", broken at entry " + audit.broken_at_log_id));
    } else {
        note("audit trail check arrives with Batch 8 Part 1");
    }

    console.log("\nSummary: " + protectedCount + " of " + papers.length + " papers fully protected, " + problems + " problem(s) found.");
    await db.end();
    process.exit(problems === 0 ? 0 : 1);
})().catch((e) => { console.error("Audit stopped:", e.message); process.exit(1); });
