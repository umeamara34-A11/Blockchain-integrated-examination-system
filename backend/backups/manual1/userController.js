const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
 
// Register a new user (public sign-up is always a student)
const registerUser = async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            department_id,
            program_id
        } = req.body;
 
        // Public sign-up is always a student, whatever the caller sends
        const role_id = 5;
 
        // Check required fields
        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "Full name, email and password are required"
            });
        }
 
        // Check if email already exists
        const [existingUser] = await db.query(
            "SELECT user_id FROM users WHERE email = ?",
            [email]
        );
 
        if (existingUser.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }
 
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
 
        // Save user in database
        const [result] = await db.query(
            `INSERT INTO users
            (role_id, department_id, program_id, full_name, email, password)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                role_id,
                department_id || null,
                program_id || null,
                full_name,
                email,
                hashedPassword
            ]
        );
 
        res.status(201).json({
            message: "User registered successfully",
            user_id: result.insertId
        });
 
    } catch (error) {
        console.error("Registration error:", error.message);
 
        res.status(500).json({
            message: "Registration failed"
        });
    }
};
 
 
// Login user
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
 
        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }
 
        // Find user by email
        const [users] = await db.query(
            `SELECT
                user_id,
                role_id,
                department_id,
                program_id,
                full_name,
                email,
                password
             FROM users
             WHERE email = ?`,
            [email]
        );
 
        // Check if user exists
        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }
 
        const user = users[0];
 
        // Compare entered password with hashed password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );
 
        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }
 
        // Create JWT token
        const token = jwt.sign(
            {
                user_id: user.user_id,
                role_id: user.role_id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );
 
        // Send successful login response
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
 
 
// Export functions
module.exports = {
    registerUser,
    loginUser
};
 












