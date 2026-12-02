const bcrypt = require("bcrypt");
const db = require("../config/db");
const { auditLog } = require("../services/securityService");
const { passwordProblem } = require("../utils/validators");

// =====================================================
// ADMIN MODULE - USER MANAGEMENT
// The admin can create, view, update, deactivate users
// and reset passwords. Users are never deleted, only
// deactivated, so old papers and audit logs stay valid.
// =====================================================

// Columns we send back. The password column is left out on purpose.
const SAFE_COLUMNS =
    "user_id, role_id, department_id, program_id, registration_no, " +
    "full_name, email, phone, status, last_login, created_at";

// The logged-in admin's id (set by the login middleware)
function getMyId(req) {
    return req.user.user_id || req.user.id;
}


// =====================================================
// LIST ALL ROLES
// =====================================================

const getRoles = async (req, res) => {
    try {
        const [roles] = await db.query("SELECT * FROM roles");
        res.json({ roles });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// LIST USERS
// Optional filters: ?role_id=5&department_id=3&status=Active&search=ali
// Deactivated accounts page: ?status=Inactive
// =====================================================

const getUsers = async (req, res) => {
    try {
        const { role_id, department_id, status, search } = req.query;

        let sql = "SELECT " + SAFE_COLUMNS + " FROM users WHERE 1=1";
        const values = [];

        if (role_id) {
            sql += " AND role_id = ?";
            values.push(role_id);
        }

        if (department_id) {
            sql += " AND department_id = ?";
            values.push(department_id);
        }

        if (status) {
            if (status !== "Active" && status !== "Inactive") {
                return res.status(400).json({
                    message: "Status must be Active or Inactive"
                });
            }
            sql += " AND status = ?";
            values.push(status);
        }

        if (search) {
            sql += " AND (full_name LIKE ? OR email LIKE ? OR registration_no LIKE ?)";
            const like = "%" + search + "%";
            values.push(like, like, like);
        }

        sql += " ORDER BY user_id";

        const [users] = await db.query(sql, values);
        res.json({ count: users.length, users });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// GET ONE USER
// =====================================================

const getUserById = async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT " + SAFE_COLUMNS + " FROM users WHERE user_id = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ user: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// CREATE A USER
// =====================================================

const createUser = async (req, res) => {
    try {
        const {
            full_name, email, password, role_id,
            phone, department_id, program_id, registration_no
        } = req.body || {};

        // 1. Required fields
        if (!full_name || !email || !password || !role_id) {
            return res.status(400).json({
                message: "Full name, email, password and role are required"
            });
        }

        // 2. Password rule
        if (passwordProblem(password)) {
            return res.status(400).json({
                message: passwordProblem(password)
            });
        }

        // 3. Role must exist
        const [roleRows] = await db.query(
            "SELECT role_id FROM roles WHERE role_id = ?",
            [role_id]
        );

        if (roleRows.length === 0) {
            return res.status(400).json({ message: "Invalid role" });
        }

        // Faculty and HOD must belong to a department (the HOD review rules depend on it)
        if ([2, 3].includes(Number(role_id)) && !department_id) {
            return res.status(400).json({
                message: "Faculty and HOD accounts need a department"
            });
        }

        // 4. Email must be new
        const [emailRows] = await db.query(
            "SELECT user_id FROM users WHERE email = ?",
            [email.trim()]
        );

        if (emailRows.length > 0) {
            return res.status(400).json({ message: "Email already exists" });
        }

        // 5. Hash the password, never store it as plain text
        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            `INSERT INTO users
             (role_id, department_id, program_id, registration_no,
              full_name, email, password, phone, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active')`,
            [
                role_id,
                department_id || null,
                program_id || null,
                registration_no || null,
                full_name,
                email.trim(),
                hashedPassword,
                phone || null
            ]
        );

        await auditLog(getMyId(req), "USER_CREATED", "User", result.insertId,
            `role_id=${role_id}`, req.ip);
        res.status(201).json({
            message: "User created successfully",
            user_id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// UPDATE A USER (name, phone, role, department)
// =====================================================

const updateUser = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { full_name, phone, role_id, department_id } = req.body || {};

        const [rows] = await db.query(
            "SELECT user_id, role_id FROM users WHERE user_id = ?",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        // The admin must not change their own role
        if (id === getMyId(req) && role_id && Number(role_id) !== rows[0].role_id) {
            return res.status(400).json({
                message: "You cannot change your own role"
            });
        }

        // New role must exist
        if (role_id) {
            const [roleRows] = await db.query(
                "SELECT role_id FROM roles WHERE role_id = ?",
                [role_id]
            );

            if (roleRows.length === 0) {
                return res.status(400).json({ message: "Invalid role" });
            }
        }

        // COALESCE keeps the old value when nothing new is sent
        await db.query(
            `UPDATE users
             SET full_name = COALESCE(?, full_name),
                 phone = COALESCE(?, phone),
                 role_id = COALESCE(?, role_id),
                 department_id = COALESCE(?, department_id)
             WHERE user_id = ?`,
            [
                full_name || null,
                phone || null,
                role_id || null,
                department_id || null,
                id
            ]
        );

        await auditLog(getMyId(req), "USER_UPDATED", "User", id,
            "fields: " + Object.keys(req.body || {}).join(","), req.ip);
        res.json({ message: "User updated successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// ACTIVATE / DEACTIVATE A USER
// =====================================================

const setUserStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status } = req.body || {};

        if (status !== "Active" && status !== "Inactive") {
            return res.status(400).json({
                message: "Status must be Active or Inactive"
            });
        }

        // The admin must not lock themselves out
        if (id === getMyId(req)) {
            return res.status(400).json({
                message: "You cannot change your own status"
            });
        }

        const [result] = await db.query(
            "UPDATE users SET status = ? WHERE user_id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        await auditLog(getMyId(req), "USER_STATUS_CHANGED", "User", id, "now " + status, req.ip);
        res.json({ message: "User is now " + status });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// RESET A USER'S PASSWORD
// =====================================================

const resetPassword = async (req, res) => {
    try {
        const { new_password } = req.body || {};

        if (!new_password || passwordProblem(new_password)) {
            return res.status(400).json({
                message: passwordProblem(new_password) || "New password is required"
            });
        }

        const hashedPassword = await bcrypt.hash(new_password, 10);

        const [result] = await db.query(
            "UPDATE users SET password = ?, token_version = token_version + 1, failed_attempts = 0, locked_until = NULL WHERE user_id = ?",
            [hashedPassword, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        await auditLog(getMyId(req), "USER_PASSWORD_RESET", "User", Number(req.params.id),
            "Password reset by admin", req.ip);
        res.json({ message: "Password reset successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

// =====================================================
// DEPARTMENTS: LIST (with active / inactive user counts)
// =====================================================

const getDepartments = async (req, res) => {
    try {
        const [departments] = await db.query(
            `SELECT d.department_id, d.department_name, d.created_at,
                    (SELECT COUNT(*) FROM users u
                      WHERE u.department_id = d.department_id
                        AND u.status = 'Active') AS active_users,
                    (SELECT COUNT(*) FROM users u
                      WHERE u.department_id = d.department_id
                        AND u.status = 'Inactive') AS inactive_users
             FROM departments d
             ORDER BY d.department_id`
        );

        res.json({ count: departments.length, departments });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// DEPARTMENTS: CREATE
// =====================================================

const createDepartment = async (req, res) => {
    try {
        const { department_name } = req.body || {};

        if (!department_name || !department_name.trim()) {
            return res.status(400).json({ message: "Department name is required" });
        }

        const [existing] = await db.query(
            "SELECT department_id FROM departments WHERE department_name = ?",
            [department_name.trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({ message: "Department already exists" });
        }

        const [result] = await db.query(
            "INSERT INTO departments (department_name) VALUES (?)",
            [department_name.trim()]
        );

        await auditLog(getMyId(req), "DEPARTMENT_CREATED", "Department", result.insertId,
            "Created department " + department_name.trim(), req.ip);

        res.status(201).json({
            message: "Department created successfully",
            department_id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};


// =====================================================
// DEPARTMENTS: RENAME
// =====================================================

const updateDepartment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { department_name } = req.body || {};

        if (!department_name || !department_name.trim()) {
            return res.status(400).json({ message: "Department name is required" });
        }

        const [duplicate] = await db.query(
            "SELECT department_id FROM departments WHERE department_name = ? AND department_id <> ?",
            [department_name.trim(), id]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({ message: "Another department already has this name" });
        }

        const [result] = await db.query(
            "UPDATE departments SET department_name = ? WHERE department_id = ?",
            [department_name.trim(), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Department not found" });
        }

        await auditLog(getMyId(req), "DEPARTMENT_UPDATED", "Department", id,
            "Renamed to " + department_name.trim(), req.ip);

        res.json({ message: "Department updated successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = {
    getRoles,
    getUsers,
    getUserById,
    createUser,
    updateUser,
    setUserStatus,
    resetPassword,
    getDepartments,
    createDepartment,
    updateDepartment
};