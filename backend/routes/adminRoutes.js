const express = require("express");

const {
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
} = require("../controllers/adminController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// These routes are added to /api/admin
// Role: 1 = Admin only

router.get("/roles", authenticateUser, allowRoles(1), getRoles);

router.get("/users", authenticateUser, allowRoles(1), getUsers);
router.get("/users/:id", authenticateUser, allowRoles(1), getUserById);
router.post("/users", authenticateUser, allowRoles(1), createUser);
router.put("/users/:id", authenticateUser, allowRoles(1), updateUser);
router.patch("/users/:id/status", authenticateUser, allowRoles(1), setUserStatus);
router.patch("/users/:id/password", authenticateUser, allowRoles(1), resetPassword);

// Departments
router.get("/departments", authenticateUser, allowRoles(1), getDepartments);
router.post("/departments", authenticateUser, allowRoles(1), createDepartment);
router.put("/departments/:id", authenticateUser, allowRoles(1), updateDepartment);

module.exports = router;