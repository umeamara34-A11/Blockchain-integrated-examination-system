const fs = require("fs");

function removeFile(filePath) {
    try {
        if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {
        console.error("Could not delete file:", e.message);
    }
}

// Put BEFORE the upload middleware. If the request ends with an error
// (400, 404, 409, 500 ...), the uploaded file is deleted so unencrypted
// exam papers are never left lying in the uploads folder.
function cleanupFailedUpload(req, res, next) {
    res.on("finish", () => {
        if (res.statusCode >= 400 && req.file) removeFile(req.file.path);
    });
    next();
}

// Put AFTER the upload middleware. The browser can claim any file is a PDF,
// so the first bytes of the file are checked: a real PDF starts with "%PDF-".
function requirePdfContent(req, res, next) {
    if (!req.file) return next();

    const head = Buffer.alloc(5);
    try {
        const fd = fs.openSync(req.file.path, "r");
        fs.readSync(fd, head, 0, 5, 0);
        fs.closeSync(fd);
    } catch (e) {
        removeFile(req.file.path);
        return res.status(400).json({ message: "Could not read the uploaded file" });
    }

    if (head.toString("latin1") !== "%PDF-") {
        removeFile(req.file.path);
        return res.status(400).json({ message: "The uploaded file is not a real PDF" });
    }
    next();
}

module.exports = { cleanupFailedUpload, requirePdfContent };