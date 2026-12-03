// Last middleware in server.js. Turns every error into a clean JSON reply
// (no HTML pages, no stack traces) and logs the real reason on the server.
const notFound = (req, res) => {
    res.status(404).json({ message: "Route not found" });
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    // multer (file upload) problems
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File is too large. Maximum size is 10 MB" });
    }
    if (err.name === "MulterError") {
        return res.status(400).json({ message: "Upload error: " + err.message });
    }
    if (err.message === "Only PDF files are allowed") {
        return res.status(400).json({ message: err.message });
    }

    // body-parser problems (bad JSON, body too big)
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Request body is not valid JSON" });
    }
    if (err.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large" });
    }

    console.error("Unhandled error:", process.env.NODE_ENV === "production" ? err.message : (err.stack || err.message));
    res.status(500).json({ message: "Something went wrong on the server" });
};

module.exports = { notFound, errorHandler };