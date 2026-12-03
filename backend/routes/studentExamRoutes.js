const express = require("express");

const {
    getAvailableCourses,
    enrollInCourse,
    getMyEnrollments,
    dropEnrollment,
    getMyExams,
    registerForExam,
    getMyRegistrations,
    cancelRegistration,
    getRollSlip,
    getRollSlipPdf
} = require("../controllers/studentExamController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// These routes are added to /api/students
// Role 5 = Student

// Courses and enrollment
router.get("/available-courses", authenticateUser, allowRoles(5), getAvailableCourses);
router.post("/enroll", authenticateUser, allowRoles(5), enrollInCourse);
router.get("/enrollments", authenticateUser, allowRoles(5), getMyEnrollments);
router.patch("/enrollments/:enrollment_id/drop", authenticateUser, allowRoles(5), dropEnrollment);

// Exams for my courses
router.get("/my-exams", authenticateUser, allowRoles(5), getMyExams);

// Exam registration and roll number slip
router.post("/exam-registrations", authenticateUser, allowRoles(5), registerForExam);
router.get("/exam-registrations", authenticateUser, allowRoles(5), getMyRegistrations);
router.patch("/exam-registrations/:registration_id/cancel", authenticateUser, allowRoles(5), cancelRegistration);
router.get("/roll-slip/:registration_id", authenticateUser, allowRoles(5), getRollSlip);
router.get("/roll-slip/:registration_id/pdf", authenticateUser, allowRoles(5), getRollSlipPdf);

module.exports = router;
