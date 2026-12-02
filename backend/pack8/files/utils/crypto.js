// Security helpers for exam papers. Uses only Node's built-in crypto (free, no packages).
//   SHA-256 : fingerprint of a paper, so any change is detected
//   AES-256 : encrypts the paper file (confidentiality)
//   RSA     : signs the fingerprint (proof of who submitted) and wraps the AES key
const crypto = require("crypto");
const fs = require("fs");

// ---------- SHA-256 ----------
const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");
const sha256File = (filePath) => sha256(fs.readFileSync(filePath));

// ---------- HMAC-SHA256 (a hash that needs a secret key) ----------
// Without the key nobody can recompute it, so it cannot be forged by editing the database.
const hmacSha256 = (key, data) => crypto.createHmac("sha256", key).update(data).digest("hex");

// Compares two strings in constant time (no timing leak)
function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// ---------- AES-256-GCM ----------
// Output layout: [12 bytes IV][16 bytes auth tag][encrypted data]
function aesEncrypt(buffer, key = crypto.randomBytes(32)) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return { encrypted: Buffer.concat([iv, cipher.getAuthTag(), enc]), key };
}

function aesDecrypt(encrypted, key) {
  const iv = encrypted.subarray(0, 12);
  const tag = encrypted.subarray(12, 28);
  const data = encrypted.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]); // throws if tampered
}

// ---------- RSA ----------
function generateRsaKeyPair() {
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
}

// Sign a hash (hex string) with a private key -> base64 signature
function signHash(hashHex, privateKeyPem) {
  const s = crypto.createSign("RSA-SHA256");
  s.update(hashHex);
  return s.sign(privateKeyPem, "base64");
}

function verifySignature(hashHex, signatureB64, publicKeyPem) {
  const v = crypto.createVerify("RSA-SHA256");
  v.update(hashHex);
  return v.verify(publicKeyPem, signatureB64, "base64");
}

// Protect the AES key with an RSA public key (only the private key owner can open it)
const wrapKey = (aesKey, publicKeyPem) =>
  crypto.publicEncrypt({ key: publicKeyPem, oaepHash: "sha256", padding: crypto.constants.RSA_PKCS1_OAEP_PADDING }, aesKey).toString("base64");

const unwrapKey = (wrappedB64, privateKeyPem) =>
  crypto.privateDecrypt({ key: privateKeyPem, oaepHash: "sha256", padding: crypto.constants.RSA_PKCS1_OAEP_PADDING }, Buffer.from(wrappedB64, "base64"));

module.exports = {
  sha256, sha256File, hmacSha256, safeEqual,
  aesEncrypt, aesDecrypt,
  generateRsaKeyPair, signHash, verifySignature, wrapKey, unwrapKey,
};
