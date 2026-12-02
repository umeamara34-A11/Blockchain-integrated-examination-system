const express = require("express");

const {
    registerUser,
    loginUser
} = require("../controllers/userController");

const { logout, changePassword } = require("../controllers/accountController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Register user
router.post("/register", registerUser);

// Login user
router.post("/login", loginUser);

// Protected profile
router.get(
    "/profile",
    authenticateUser,
    (req, res) => {
        res.json({
            message: "You are authorized to access this protected route.",
            user: req.user
        });
    }
);

// Student-only test route
router.get(
    "/student-area",
    authenticateUser,
    allowRoles(5),
    (req, res) => {
        res.json({
            message: "Welcome to the student area.",
            user: req.user
        });
    }
);

// Logout (cancels all old tokens) and change own password
router.post("/logout", authenticateUser, logout);
router.post("/change-password", authenticateUser, changePassword);

module.exports = router;