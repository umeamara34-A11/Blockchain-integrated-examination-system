// Offline self-test (no server, no database needed, changes nothing).
//   Part A: SHA-256 / AES-256-GCM / RSA against known answers and tamper cases
//   Part B: the paper-vetting rules, one defect at a time
// Run from D:\FYP\backend:  node scripts/selfTest.js
const crypto = require("crypto");
const c = require("../utils/crypto");
const { validatePaper } = require("../utils/paperValidator");

let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "PASS  " : "FAIL  ") + name + (cond ? "" : "  " + extra)); };

console.log("== Part A: cryptography");
// SHA-256 known answers (FIPS 180-4 examples)
ok("SHA-256 of 'abc' matches the official value",
   c.sha256("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
ok("SHA-256 of empty input matches the official value",
   c.sha256("") === "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
ok("one changed character gives a completely different hash",
   c.sha256("exam paper") !== c.sha256("exam paper!"));

// AES-256-GCM known answer (NIST GCM test case 14: zero key, zero IV, 16 zero bytes)
const kat = crypto.createCipheriv("aes-256-gcm", Buffer.alloc(32), Buffer.alloc(12));
const ct = Buffer.concat([kat.update(Buffer.alloc(16)), kat.final()]);
ok("AES-256-GCM matches the NIST test vector",
   ct.toString("hex") === "cea7403d4d606b6e074ec5d3baf39d18" &&
   kat.getAuthTag().toString("hex") === "d0d1c8a799996bf0265b98b5d48ab919");

const data = Buffer.from("%PDF-1.4 exam paper " + "x".repeat(1000));
const key = crypto.randomBytes(32);
const e1 = c.aesEncrypt(data, key), e2 = c.aesEncrypt(data, key);
ok("AES round trip returns the original bytes", Buffer.compare(c.aesDecrypt(e1.encrypted, key), data) === 0);
ok("same data encrypted twice gives different output (random IV)", Buffer.compare(e1.encrypted, e2.encrypted) !== 0);
let threw = false; try { c.aesDecrypt(e1.encrypted, crypto.randomBytes(32)); } catch { threw = true; }
ok("AES with the wrong key fails", threw);
const flipped = Buffer.from(e1.encrypted); flipped[flipped.length - 1] ^= 1;
threw = false; try { c.aesDecrypt(flipped, key); } catch { threw = true; }
ok("AES detects one flipped bit in the ciphertext", threw);
const flippedTag = Buffer.from(e1.encrypted); flippedTag[15] ^= 1;
threw = false; try { c.aesDecrypt(flippedTag, key); } catch { threw = true; }
ok("AES detects a changed authentication tag", threw);
ok("encrypted output does not contain the plain text", !e1.encrypted.includes(Buffer.from("exam paper")));

const A = c.generateRsaKeyPair(), B = c.generateRsaKeyPair();
const h = c.sha256(data);
const sig = c.signHash(h, A.privateKey);
ok("RSA key is 2048 bits", crypto.createPublicKey(A.publicKey).asymmetricKeyDetails.modulusLength === 2048);
ok("RSA signature verifies with the right public key", c.verifySignature(h, sig, A.publicKey));
ok("RSA signature fails with someone else's public key", !c.verifySignature(h, sig, B.publicKey));
ok("RSA signature fails if the signed hash changes", !c.verifySignature(c.sha256("other"), sig, A.publicKey));
const badSig = Buffer.from(sig, "base64"); badSig[5] ^= 1;
ok("RSA signature fails if one bit of the signature changes", !c.verifySignature(h, badSig.toString("base64"), A.publicKey));
ok("signing the same hash twice gives the same signature (deterministic)", c.signHash(h, A.privateKey) === sig);
const wrapped = c.wrapKey(key, A.publicKey);
ok("RSA-OAEP key wrap round trip", Buffer.compare(c.unwrapKey(wrapped, A.privateKey), key) === 0);
threw = false; try { c.unwrapKey(wrapped, B.privateKey); } catch { threw = true; }
ok("RSA-OAEP unwrap fails with the wrong private key", threw);

console.log("\n== Part B: paper vetting rules");
const CLOS = [{ clo_id: 1, clo_code: "CLO1" }, { clo_id: 2, clo_code: "CLO2" }, { clo_id: 3, clo_code: "CLO3" }];
const base = () => ({
    total_marks: 50, duration_min: 120,
    questions: [
        { no: 1, text: "Explain the client-server architecture and the role of HTTP.", marks: 8,  clos: ["CLO1"] },
        { no: 2, text: "Describe static and dynamic web pages with examples.",          marks: 8,  clos: ["CLO1"] },
        { no: 3, text: "Design an HTML and CSS registration form with validation.",     marks: 12, clos: ["CLO2"] },
        { no: 4, text: "Develop a responsive page layout using CSS flexbox or grid.",   marks: 10, clos: ["CLO2"] },
        { no: 5, text: "Apply server-side scripting to connect a form to a database.",  marks: 12, clos: ["CLO3"] },
    ],
});
const tweak = (fn) => { const p = base(); fn(p); return p; };
const cases = [
    ["a correct paper has no errors", base(), []],
    ["question too short", tweak(p => p.questions[0].text = "Explain HTTP?"), ["Q1: question is too short or vague"]],
    ["14 characters is too short", tweak(p => p.questions[0].text = "12345678901234"), ["Q1: question is too short or vague"]],
    ["15 characters is accepted", tweak(p => p.questions[0].text = "123456789012345"), []],
    ["only spaces inside a short text is still short", tweak(p => p.questions[0].text = "   Explain    HTTP   "), ["Q1: question is too short or vague"]],
    ["duplicate question (different case and spacing)", tweak(p => p.questions[2].text = "  EXPLAIN the client-server   architecture and the role of HTTP. "), ["Q3: duplicate question"]],
    ["decimal marks rejected", tweak(p => { p.questions[1].marks = 7.5; }), ["Q2: marks must be a positive whole number", "Question marks add up to 42, but total marks is 50"]],
    ["negative marks rejected", tweak(p => { p.questions[1].marks = -8; }), ["Q2: marks must be a positive whole number", "Question marks add up to 42, but total marks is 50"]],
    ["zero marks rejected", tweak(p => { p.questions[1].marks = 0; }), ["Q2: marks must be a positive whole number", "Question marks add up to 42, but total marks is 50"]],
    ["marks sent as text are rejected", tweak(p => { p.questions[1].marks = "8"; }), ["Q2: marks must be a positive whole number", "Question marks add up to 42, but total marks is 50"]],
    ["marks do not add up to the total", tweak(p => p.total_marks = 60), ["Question marks add up to 50, but total marks is 60"]],
    ["total marks sent as text still compared correctly", tweak(p => p.total_marks = "50"), []],
    ["CLO from another course", tweak(p => p.questions[4].clos = ["CLO5"]), ["Q5: CLO5 does not belong to this course", "CLO3 is not assessed by any question"]],
    ["question with an empty CLO list", tweak(p => p.questions[1].clos = []), ["Q2: no CLO is mapped"]],
    ["question with no CLO field", tweak(p => delete p.questions[1].clos), ["Q2: no CLO is mapped"]],
    ["a course CLO that no question assesses", tweak(p => p.questions[4].clos = ["CLO2"]), ["CLO3 is not assessed by any question"]],
    ["question mapped to two CLOs is valid", tweak(p => p.questions[0].clos = ["CLO1", "CLO3"]), []],
    ["same CLO listed twice is valid", tweak(p => p.questions[0].clos = ["CLO1", "CLO1"]), []],
    ["numbering gap", tweak(p => p.questions[2].no = 4), ["Q4: question numbering should be Q3"]],
    ["numbers sent as text are rejected", tweak(p => p.questions[0].no = "1"), ["Q1: question numbering should be Q1"]],
    ["missing duration", tweak(p => delete p.duration_min), ["Exam duration (duration_min) is missing"]],
    ["zero duration", tweak(p => p.duration_min = 0), ["Exam duration (duration_min) is missing"]],
    ["duration that is not a number", tweak(p => p.duration_min = "abc"), ["Exam duration (duration_min) is missing"]],
    ["duration sent as text number is accepted", tweak(p => p.duration_min = "120"), []],
    ["no questions", tweak(p => p.questions = []), ["The paper has no questions"]],
    ["questions is not a list", tweak(p => p.questions = "hello"), ["The paper has no questions"]],
];
for (const [name, paper, expected] of cases) {
    const got = validatePaper(paper, CLOS);
    const same = JSON.stringify([...got].sort()) === JSON.stringify([...expected].sort());
    ok(name, same, `\n        expected: ${JSON.stringify(expected)}\n        got:      ${JSON.stringify(got)}`);
}

console.log(`\nResult: ${pass} passed, ${fail} failed`);
console.log("\nNot checked by the rules (by design): whether a question's difficulty level matches its CLO,");
console.log("whether a question is on-topic, and whether the question list matches the text inside the PDF.");
process.exit(fail ? 1 : 0);
