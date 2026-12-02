const jwt = require("jsonwebtoken");
const db = require("../config/db");

// Checks the token AND checks the database on every request, so a user who was
// deactivated or whose role was changed loses the old access straight away.
const authenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: "Access denied. Please login first."
            });
        }

        const parts = authHeader.split(" ");

        if (parts.length !== 2 || parts[0] !== "Bearer") {
            return res.status(401).json({
                message: "Invalid authorization format."
            });
        }

        // Only accept tokens signed with our own algorithm
        const decoded = jwt.verify(parts[1], process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });

        // Current account state comes from the database, not from the token
        const [rows] = await db.query(
            "SELECT user_id, role_id, status, token_version FROM users WHERE user_id = ?",
            [decoded.user_id]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                message: "Invalid or expired token."
            });
        }

        if (rows[0].status !== "Active") {
            return res.status(403).json({
                message: "Your account is inactive. Contact the administrator."
            });
        }

        // Logout and password changes raise token_version, which cancels older tokens
        if ((decoded.tv || 0) !== rows[0].token_version) {
            return res.status(401).json({
                message: "Session ended. Please log in again."
            });
        }

        req.user = {
            user_id: rows[0].user_id,
            role_id: rows[0].role_id
        };

        next();

    } catch (error) {
        const tokenProblem =
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError";

        if (tokenProblem) {
            return res.status(401).json({
                message: "Invalid or expired token."
            });
        }

        console.error("Authentication error:", error.message);
        return res.status(500).json({
            message: "Could not check your login. Try again."
        });
    }
};

module.exports = authenticateUser;