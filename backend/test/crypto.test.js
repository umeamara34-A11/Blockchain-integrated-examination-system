const test = require("node:test");
const assert = require("node:assert");
const c = require("../utils/crypto");

test("sha256 is stable and correct", () => {
    assert.strictEqual(c.sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
test("safeEqual compares strings", () => {
    assert.ok(c.safeEqual("abc", "abc"));
    assert.ok(!c.safeEqual("abc", "abd"));
    assert.ok(!c.safeEqual("abc", "abcd"));
});
test("AES-GCM round trip and tamper detection", () => {
    const { encrypted, key } = c.aesEncrypt(Buffer.from("secret paper"));
    assert.strictEqual(c.aesDecrypt(encrypted, key).toString(), "secret paper");
    encrypted[encrypted.length - 1] ^= 1;
    assert.throws(() => c.aesDecrypt(encrypted, key));
});
test("RSA sign/verify and key wrapping", () => {
    const { publicKey, privateKey } = c.generateRsaKeyPair();
    const h = c.sha256("data");
    const sig = c.signHash(h, privateKey);
    assert.ok(c.verifySignature(h, sig, publicKey));
    assert.ok(!c.verifySignature(c.sha256("other"), sig, publicKey));
    const aes = Buffer.alloc(32, 7);
    assert.ok(c.unwrapKey(c.wrapKey(aes, publicKey), privateKey).equals(aes));
});
