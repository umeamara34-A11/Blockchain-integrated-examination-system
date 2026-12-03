// One log line per request: method, path, status, ms, user id (when known). Health checks are skipped.
module.exports = (req, res, next) => {
    if (req.path === "/api/health" || req.path === "/api/ready" || req.path === "/health") return next();
    const started = Date.now();
    res.on("finish", () => {
        const who = req.user && (req.user.user_id || req.user.id);
        console.log(`${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${Date.now() - started}ms${who ? " user=" + who : ""}`);
    });
    next();
};
