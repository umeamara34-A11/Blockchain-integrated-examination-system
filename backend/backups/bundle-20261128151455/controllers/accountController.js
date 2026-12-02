// Account safety: logout and change password.
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { auditLog } = require("../services/securityService");
const { passwordProblem } = require("../utils/validators");

// POST /api/account/logout
// Raising token_version cancels every token this user has, on every device.
const logout = async (req, res) => {
    try {
        await db.query("UPDATE users SET token_version = token_version + 1 WHERE user_id = ?", [req.user.user_id]);
        await auditLog(req.user.user_id, "LOGOUT", "User", req.user.user_id, "Logged out", req.ip);
        res.json({ message: "Logged out. All your sessions are closed." });
    } catch (error) {
        console.error("Logout error:", error.message);
        res.status(500).json({ message: "Logout failed" });
    }
};

// POST /api/account/change-password   { old_password, new_password }
const changePassword = async (req, res) => {
    try {
        const { old_password, new_password } = req.body || {};

        if (typeof old_password !== "string" || typeof new_password !== "string") {
            return res.status(400).json({ message: "Old and new password are required" });
        }

        const problem = passwordProblem(new_password);
        if (problem) {
            return res.status(400).json({ message: problem });
        }

        const [rows] = await db.query("SELECT password FROM users WHERE user_id = ?", [req.user.user_id]);
        if (rows.length === 0 || !(await bcrypt.compare(old_password, rows[0].password))) {
            await auditLog(req.user.user_id, "PASSWORD_CHANGE_FAILED", "User", req.user.user_id,
                "Wrong old password", req.ip);
            return res.status(401).json({ message: "Old password is not correct" });
        }

        if (old_password === new_password) {
            return res.status(400).json({ message: "New password must be different from the old one" });
        }

        // The new password is saved and every old token is cancelled
        const hashed = await bcrypt.hash(new_password, 10);
        await db.query(
            "UPDATE users SET password = ?, token_version = token_version + 1 WHERE user_id = ?",
            [hashed, req.user.user_id]
        );
        await auditLog(req.user.user_id, "PASSWORD_CHANGED", "User", req.user.user_id, "Changed by the user", req.ip);

        res.json({ message: "Password changed. Please log in again." });
    } catch (error) {
        console.error("Change password error:", error.message);
        res.status(500).json({ message: "Could not change the password" });
    }
};

module.exports = { logout, changePassword };
