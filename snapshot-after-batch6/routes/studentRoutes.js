const express = require("express");

const {
    getStudentExamSchedules
} = require("../controllers/studentController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// =====================================================
// STUDENT: VIEW EXAM SCHEDULES
// =====================================================

router.get(
    "/exam-schedules",
    authenticateUser,
    allowRoles(5),
    getStudentExamSchedules
);

module.exports = router;