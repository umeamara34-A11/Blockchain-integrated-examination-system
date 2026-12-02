const express = require("express");

const {
    createExamSchedule,
    getExamSchedules,
    getExamScheduleById
} = require("../controllers/examController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();


// =====================================================
// EXAM CELL: CREATE EXAM SCHEDULE
// =====================================================

router.post(
    "/schedule",
    authenticateUser,
    allowRoles(4),
    createExamSchedule
);


// =====================================================
// EXAM CELL: VIEW ALL EXAM SCHEDULES
// =====================================================

router.get(
    "/schedules",
    authenticateUser,
    allowRoles(4),
    getExamSchedules
);


// =====================================================
// EXAM CELL: VIEW SINGLE EXAM SCHEDULE
// =====================================================

router.get(
    "/schedules/:schedule_id",
    authenticateUser,
    allowRoles(4),
    getExamScheduleById
);


module.exports = router;