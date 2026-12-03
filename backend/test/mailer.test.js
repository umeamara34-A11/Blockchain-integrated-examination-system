const test = require("node:test");
const assert = require("node:assert");
const { sendMail, renderTemplate } = require("../services/mailer");

test("sendMail logs instead of throwing when SMTP is not configured", async () => {
    delete process.env.SMTP_HOST;
    const r = await sendMail("a@b.c", "Hi", "Body");
    assert.deepStrictEqual(r, { sent: false, logged: true });
});
test("template escapes HTML", () => {
    assert.ok(!renderTemplate("<b>x</b>", "<script>").includes("<script>"));
});
