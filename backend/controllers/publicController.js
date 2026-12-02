// Public verification: no login. Upload a PDF, get Authentic / Tampered / Not Found.
const multer = require("multer");
const { sha256 } = require("../utils/crypto");
const { publicVerify } = require("../services/securityService");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
        file.mimetype === "application/pdf" ? cb(null, true) : cb(new Error("Only PDF files are allowed"), false),
});

const handler = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "Upload a PDF in the field named document" });
        const out = await publicVerify(sha256(req.file.buffer), req.body && req.body.reference, req.ip);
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

module.exports = { publicVerifyRoute };
