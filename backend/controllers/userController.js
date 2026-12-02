const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { auditLog } = require("../services/securityService");
const { cleanEmail, passwordProblem } = require("../utils/validators");

// Used when the email does not exist, so a missing user takes as long to
// answer as a wrong password (stops attackers guessing which emails exist).
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-1", 10);

// An account is locked for 15 minutes after 5 wrong passwords in a row
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

// Counts one wrong password, and locks the account when the limit is reached
async function recordFailure(user, ip) {
    const count = user.failed_attempts + 1;
    if (count >= MAX_FAILED) {
        await db.query(
            "UPDATE users SET failed_attempts = 0, locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE user_id = ?",
            [LOCK_MINUTES, user.user_id]
        );
        await auditLog(user.user_id, "ACCOUNT_LOCKED", "User", user.user_id,
            "Locked for " + LOCK_MINUTES + " minutes after " + MAX_FAILED + " wrong passwords", ip);
    } else {
        await db.query("UPDATE users SET failed_attempts = ? WHERE user_id = ?", [count, user.user_id]);
    }
}

// Register a new user (public sign-up is always a student)
const registerUser = async (req, res) => {
    try {
        const body = req.body || {};
        const { password, department_id, program_id } = body;
        const full_name = typeof body.full_name === "string" ? body.full_name.trim() : "";
        const email = cleanEmail(body.email);

        // Public sign-up is always a student, whatever the caller sends
        const role_id = 5;

        // SIGNUP_MODE in .env: approval (default) = admin must activate, open = active at once, off = disabled
        const mode = String(process.env.SIGNUP_MODE || "approval").toLowerCase();
        if (mode === "off") {
            return res.status(403).json({
                message: "Self sign-up is disabled. Contact the administrator."
            });
        }
        const status = mode === "open" ? "Active" : "Inactive";

        if (!full_name || !body.email || !password) {
            return res.status(400).json({
                message: "Full name, email and password are required"
            });
        }

        if (full_name.length > 100) {
            return res.status(400).json({
                message: "Full name must be 100 characters or fewer"
            });
        }

        if (!email) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        const problem = passwordProblem(password);
        if (problem) {
            return res.status(400).json({ message: problem });
        }

        // Optional ids must be whole numbers
        for (const value of [department_id, program_id]) {
            if (value !== undefined && value !== null && value !== "" &&
                !Number.isInteger(Number(value))) {
                return res.status(400).json({
                    message: "Department and program must be valid ids"
                });
            }
        }

        const [existingUser] = await db.query(
            "SELECT user_id FROM users WHERE email = ?",
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            `INSERT INTO users
            (role_id, department_id, program_id, full_name, email, password, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                role_id,
                department_id || null,
                program_id || null,
                full_name,
                email,
                hashedPassword,
                status
            ]
        );

        await auditLog(result.insertId, "USER_REGISTERED", "User", result.insertId,
            "Student sign-up", req.ip);

        res.status(201).json({
            message: status === "Active"
                ? "User registered successfully"
                : "Registered. An administrator must approve your account before you can log in.",
            user_id: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Email already registered" });
        }
        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({ message: "Department or program does not exist" });
        }

        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Registration failed"
        });
    }
};


// Login user
const loginUser = async (req, res) => {
    try {
        const body = req.body || {};
        const { password } = body;

        if (!body.email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        if (typeof password !== "string" || password.length > 200) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        const email = cleanEmail(body.email);

        let user = null;
        if (email) {
            const [users] = await db.query(
                `SELECT
                    user_id,
                    role_id,
                    department_id,
                    program_id,
                    full_name,
                    email,
                    password,
                    status,
                    token_version,
                    failed_attempts,
                    (locked_until IS NOT NULL AND locked_until > NOW()) AS is_locked
                 FROM users
                 WHERE email = ?`,
                [email]
            );
            user = users[0] || null;
        }

        // A locked account is refused before the password is even checked
        if (user && user.is_locked) {
            await auditLog(user.user_id, "LOGIN_BLOCKED", "User", user.user_id,
                "Account is locked", req.ip);
            return res.status(423).json({
                message: "Too many wrong passwords. Account locked for " + LOCK_MINUTES + " minutes."
            });
        }

        // Always run one bcrypt comparison, even when the user does not exist
        const passwordMatch = await bcrypt.compare(
            password,
            user ? user.password : DUMMY_HASH
        );

        if (!user || !passwordMatch) {
            if (user) await recordFailure(user, req.ip);
            await auditLog(user ? user.user_id : null, "LOGIN_FAILED", "User",
                user ? user.user_id : null, "Wrong email or password", req.ip);

            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Deactivated accounts cannot log in
        if (user.status !== "Active") {
            await auditLog(user.user_id, "LOGIN_BLOCKED", "User", user.user_id,
                "Inactive account", req.ip);

            return res.status(403).json({
                message: "Your account is inactive. Contact the administrator."
            });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                role_id: user.role_id,
                tv: user.token_version
            },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: process.env.JWT_EXPIRES_IN || "8h"
            }
        );

        await db.query(
            "UPDATE users SET last_login = NOW(), failed_attempts = 0, locked_until = NULL WHERE user_id = ?",
            [user.user_id]
        );
        await auditLog(user.user_id, "LOGIN_SUCCESS", "User", user.user_id, "Logged in", req.ip);

        res.json({
            message: "Login successful",
            token,
            user: {
                user_id: user.user_id,
                role_id: user.role_id,
                department_id: user.department_id,
                program_id: user.program_id,
                full_name: user.full_name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });
    }
};


module.exports = {
    registerUser,
    loginUser,
    recordFailure
};