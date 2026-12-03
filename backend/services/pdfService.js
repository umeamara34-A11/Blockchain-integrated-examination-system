// PDF documents: marksheet and roll number slip (pdfkit) with QR codes (qrcode).
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");

const PUBLIC_URL = () => (process.env.PUBLIC_URL || "http://localhost:5173").replace(/\/+$/, "");
const verifyUrl = (code) => `${PUBLIC_URL()}/verify/${code}`;

const INK = "#0f172a", MUTED = "#64748b", LINE = "#e2e8f0", BRAND = "#4f46e5";

// compress:false keeps the text readable in the file, so the verification code can be
// found again in an uploaded copy (used to tell Tampered from Not Found).
const newDoc = (info) => new PDFDocument({ size: "A4", margin: 48, compress: false, info });

function header(doc, title) {
    doc.rect(0, 0, doc.page.width, 92).fill(BRAND);
    doc.fillColor("#fff").font("Helvetica-Bold").fontSize(20).text("National University of Modern Languages", 48, 26);
    doc.font("Helvetica").fontSize(10.5).text("Examination Department  |  Blockchain Integrated Examination System", 48, 54);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(16).text(title, 48, 112, { align: "center", width: doc.page.width - 96 });
}

const fmt = (d) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

// d: { student, semester, program, results[], gpa, cgpa, credit_hours, code, issued_at }
async function marksheetPdf(d) {
    const doc = newDoc({ Title: `Marksheet ${d.code}`, Subject: `Marksheet ${d.code}`, Keywords: d.code, Author: "NUML Examination Department" });
    const chunks = [];
    doc.on("data", (x) => chunks.push(x));
    const finished = new Promise((res, rej) => { doc.on("end", () => res(Buffer.concat(chunks))); doc.on("error", rej); });

    header(doc, "SEMESTER MARKSHEET");
    const W = doc.page.width - 96;
    let y = 146;
    const kv = (label, value, x, yy, w) => {
        doc.fillColor(MUTED).font("Helvetica").fontSize(8.5).text(label.toUpperCase(), x, yy, { width: w });
        doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(String(value ?? "-"), x, yy + 11, { width: w });
    };
    kv("Student name", d.student.full_name, 48, y, 260);
    kv("Registration no.", d.student.registration_no || "-", 320, y, 220);
    y += 38;
    kv("Program", d.program || "-", 48, y, 260);
    kv("Semester", d.semester.semester_name, 320, y, 220);
    y += 38;
    kv("Marksheet no.", d.code, 48, y, 260);
    kv("Date of issue", fmt(d.issued_at), 320, y, 220);
    y += 44;

    // table
    const cols = [
        { h: "Code", w: 62 }, { h: "Course title", w: 190 }, { h: "Cr.Hr", w: 38, a: "center" },
        { h: "Marks", w: 62, a: "center" }, { h: "%", w: 42, a: "center" }, { h: "Grade", w: 40, a: "center" }, { h: "GP", w: 40, a: "center" },
    ];
    const drawRow = (vals, yy, head) => {
        let x = 48;
        if (head) doc.rect(48, yy - 4, W, 20).fill("#eef2ff");
        vals.forEach((v, i) => {
            doc.fillColor(head ? BRAND : INK).font(head ? "Helvetica-Bold" : "Helvetica").fontSize(9.5)
                .text(String(v).length > Math.floor(cols[i].w / 5) && i === 1 ? String(v).slice(0, Math.floor(cols[i].w / 5) - 1) + '...' : String(v), x + 4, yy, { width: cols[i].w - 8, align: cols[i].a || "left", lineBreak: false, ellipsis: true });
            x += cols[i].w;
        });
        if (!head) doc.moveTo(48, yy + 15).lineTo(48 + W, yy + 15).strokeColor(LINE).lineWidth(0.6).stroke();
    };
    drawRow(cols.map((c) => c.h), y, true);
    y += 24;
    for (const r of d.results) {
        drawRow([r.course_code, r.course_name, r.credit_hours, `${Number(r.marks_obtained)}/${Number(r.total_marks)}`,
            Number(r.percentage).toFixed(1), r.grade, Number(r.grade_points).toFixed(2)], y);
        y += 22;
    }
    y += 12;

    // GPA boxes
    const box = (label, value, x) => {
        doc.roundedRect(x, y, 150, 54, 6).strokeColor(LINE).lineWidth(1).stroke();
        doc.fillColor(MUTED).font("Helvetica").fontSize(8.5).text(label, x + 12, y + 10);
        doc.fillColor(INK).font("Helvetica-Bold").fontSize(20).text(value, x + 12, y + 24);
    };
    box("CREDIT HOURS", String(d.credit_hours), 48);
    box("SEMESTER GPA", Number(d.gpa).toFixed(2), 214);
    box("CUMULATIVE CGPA", Number(d.cgpa).toFixed(2), 380);
    y += 74;

    // QR + verification
    const qr = await QRCode.toBuffer(verifyUrl(d.code), { margin: 1, width: 220, errorCorrectionLevel: "M" });
    const qy = Math.max(y + 10, 610);
    doc.moveTo(48, qy - 10).lineTo(48 + W, qy - 10).strokeColor(LINE).lineWidth(0.8).stroke();
    doc.image(qr, 48, qy, { width: 104 });
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text("Verify this document online", 168, qy + 6);
    doc.fillColor(MUTED).font("Helvetica").fontSize(9.5)
        .text("Scan the QR code or open the link below. The fingerprint of this marksheet is recorded on the university's tamper-proof ledger.", 168, qy + 24, { width: W - 130 });
    doc.fillColor(BRAND).font("Helvetica").fontSize(9.5).text(verifyUrl(d.code), 168, qy + 62, { width: W - 130 });
    doc.fillColor(MUTED).fontSize(9).text(`Verification code: ${d.code}`, 168, qy + 80);
    doc.fillColor(MUTED).fontSize(8).text("Grades follow the university grading scheme. This is a computer generated marksheet issued by the Examination Department and is valid without a signature when verified online.", 48, 770, { width: W, align: "center" });
    doc.end();
    return finished;
}

async function rollSlipPdf(s) {
    const doc = newDoc({ Title: `Roll number slip ${s.roll_number}`, Author: "NUML Examination Department" });
    const chunks = [];
    doc.on("data", (x) => chunks.push(x));
    const finished = new Promise((res, rej) => { doc.on("end", () => res(Buffer.concat(chunks))); doc.on("error", rej); });
    header(doc, "EXAMINATION ROLL NUMBER SLIP");
    const W = doc.page.width - 96;
    doc.fillColor(MUTED).font("Helvetica").fontSize(9).text("ROLL NUMBER", 48, 160);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(26).text(s.roll_number, 48, 172);
    let y = 222;
    const row = (k, v) => {
        doc.fillColor(MUTED).font("Helvetica").fontSize(10).text(k, 48, y, { width: 110 });
        doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(String(v ?? "-"), 160, y, { width: 220 });
        y += 26;
    };
    row("Student", s.full_name); row("Registration no.", s.registration_no || "-");
    row("Course", `${s.course_code} - ${s.course_name}`); row("Exam", `${s.exam_type} (${s.total_marks} marks)`);
    row("Date", s.exam_date || "-"); row("Time", `${String(s.start_time || "").slice(0, 5)} - ${String(s.end_time || "").slice(0, 5)}`);
    row("Room", s.room || "To be announced");
    const qr = await QRCode.toBuffer(String(s.qr_token), { margin: 1, width: 240, errorCorrectionLevel: "M" });
    doc.roundedRect(392, 162, W - 344 + 8, 168, 8).strokeColor(LINE).stroke();
    doc.image(qr, 404, 172, { width: 148 });
    doc.fillColor(MUTED).font("Helvetica").fontSize(8.5).text("Show this QR to the invigilator", 392, 336, { width: 160, align: "center" });
    doc.fillColor(MUTED).fontSize(9).text("Bring a valid ID card. This QR code is unique to your registration and is used to mark your attendance.", 48, 400, { width: W });
    doc.end();
    return finished;
}

module.exports = { marksheetPdf, rollSlipPdf, verifyUrl };
