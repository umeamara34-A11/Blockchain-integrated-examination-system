// Email sending. Never throws to callers. If SMTP_HOST is not set, the email is only logged.
const nodemailer = require("nodemailer");

let transporter = null;
const configured = () => Boolean(process.env.SMTP_HOST);

function getTransporter() {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: Number(process.env.SMTP_PORT) === 465,
            auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
        });
    }
    return transporter;
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function renderTemplate(title, message) {
    return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:8px">
<div style="padding:16px 20px;border-bottom:1px solid #e5e7eb;font-weight:700">NUML Examination System</div>
<div style="padding:20px"><h2 style="margin:0 0 12px;font-size:18px">${esc(title)}</h2>
<p style="margin:0;color:#374151;line-height:1.5">${esc(message)}</p></div>
<div style="padding:12px 20px;font-size:12px;color:#6b7280">This is an automated message. Please do not reply.</div></div>`;
}

// Returns { sent, logged }. Never rejects.
async function sendMail(to, subject, message) {
    try {
        if (!to) return { sent: false, logged: false };
        if (!configured()) {
            console.log(`[mail:not-configured] to=${to} subject="${subject}"`);
            return { sent: false, logged: true };
        }
        await getTransporter().sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@localhost",
            to, subject, text: message, html: renderTemplate(subject, message)
        });
        return { sent: true, logged: false };
    } catch (e) {
        console.error("Mail error:", e.message);
        return { sent: false, logged: false };
    }
}

// Fire-and-forget: look up user emails and mail them. items = [{ user_id, title, message }]
function mailUsers(db, items) {
    (async () => {
        try {
            const ids = [...new Set(items.map((i) => i.user_id))];
            if (!ids.length) return;
            const [rows] = await db.query("SELECT user_id, email FROM users WHERE user_id IN (?)", [ids]);
            const email = new Map(rows.map((r) => [r.user_id, r.email]));
            for (const i of items) await sendMail(email.get(i.user_id), i.title, i.message);
        } catch (e) { console.error("Mail error:", e.message); }
    })();
}

module.exports = { sendMail, mailUsers, renderTemplate };
