// Public verification: no login. Upload a PDF, get Authentic / Tampered / Not Found.
const multer = require("multer");
const { sha256 } = require("../utils/crypto");
const { publicVerify } = require("../services/securityService");
const { lookupByCode, verifyMarksheetUpload } = require("../services/marksheetVerifyService");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
        file.mimetype === "application/pdf" ? cb(null, true) : cb(new Error("Only PDF files are allowed"), false),
});

const handler = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "Upload a PDF in the field named document" });
        const hash = sha256(req.file.buffer);
        const reference = req.body && req.body.reference;
        const ms = await verifyMarksheetUpload(req.file.buffer, hash, reference, req.ip);
        const out = ms || await publicVerify(hash, reference, req.ip);
        res.json({ success: true, ...out });
    } catch (e) {
        console.error("Public verify error:", e.message);
        res.status(500).json({ message: "Verification failed" });
    }
};

// POST /api/public/verify   (form field "document" = the PDF, optional "reference" = paper id)
const publicVerifyRoute = [
    (req, res, next) => upload.single("document")(req, res, (err) =>
        err ? res.status(400).json({ message: err.message }) : next()),
    handler,
];

// GET /api/public/marksheet/:code   (the QR code on a marksheet opens this)
const publicMarksheetRoute = async (req, res) => {
    try {
        const out = await lookupByCode(req.params.code, req.ip);
        res.json({ success: true, ...out });
    } catch (e) {
        console.error("Public marksheet lookup error:", e.message);
        res.status(500).json({ message: "Verification failed" });
    }
};

module.exports = { publicVerifyRoute, publicMarksheetRoute };
