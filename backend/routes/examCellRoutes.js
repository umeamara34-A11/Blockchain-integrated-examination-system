const express = require("express");

const {
    createRoom,
    getRooms,
    assignRoom,
    assignInvigilator,
    getInvigilators,
    removeInvigilator,
    getRoster,
    getOverview,
    notifyAboutSchedule,
    setFeeStatus
} = require("../controllers/examCellController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// These routes are added to /api/exams
// Roles: 1 = Admin, 4 = Exam Cell

// Rooms
router.post("/rooms", authenticateUser, allowRoles(1, 4), createRoom);
router.get("/rooms", authenticateUser, allowRoles(1, 4), getRooms);

// Room allocation for one exam
router.patch("/schedules/:schedule_id/room", authenticateUser, allowRoles(1, 4), assignRoom);

// Invigilator duty for one exam
router.post("/schedules/:schedule_id/invigilators", authenticateUser, allowRoles(1, 4), assignInvigilator);
router.get("/schedules/:schedule_id/invigilators", authenticateUser, allowRoles(1, 4), getInvigilators);
router.delete("/schedules/:schedule_id/invigilators/:invigilator_id", authenticateUser, allowRoles(1, 4), removeInvigilator);

// Students registered for one exam
router.get("/schedules/:schedule_id/roster", authenticateUser, allowRoles(1, 4), getRoster);

// Send notifications about one exam
router.post("/schedules/:schedule_id/notify", authenticateUser, allowRoles(1, 4), notifyAboutSchedule);

// Monitor all exams
router.get("/overview", authenticateUser, allowRoles(1, 4), getOverview);

// Fee status (simulated payment flag)
router.put("/fees", authenticateUser, allowRoles(1, 4), setFeeStatus);

module.exports = router;
