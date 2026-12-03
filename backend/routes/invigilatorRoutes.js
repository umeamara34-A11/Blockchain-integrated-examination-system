const express = require("express");

const {
    getMyDuties,
    getExamStudents,
    scanStudent,
    closeExam,
    getAttendanceReport,
    verifyAttendance
} = require("../controllers/invigilatorController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// These routes are added under /api/invigilator
// Roles: 6 = Invigilator, 4 = Exam Cell, 1 = Admin

// Invigilator: duties, students, scanning, closing
router.get("/duties", authenticateUser, allowRoles(2, 6), getMyDuties);
router.get("/schedules/:schedule_id/students", authenticateUser, allowRoles(2, 6), getExamStudents);
router.post("/attendance/scan", authenticateUser, allowRoles(2, 6), scanStudent);
router.post("/schedules/:schedule_id/close", authenticateUser, allowRoles(2, 6), closeExam);

// Report and verification: invigilator on duty, Exam Cell, Admin
router.get("/schedules/:schedule_id/report", authenticateUser, allowRoles(1, 4, 2, 6), getAttendanceReport);
router.get("/attendance/:attendance_id/verify", authenticateUser, allowRoles(1, 4, 2, 6), verifyAttendance);

module.exports = router;
