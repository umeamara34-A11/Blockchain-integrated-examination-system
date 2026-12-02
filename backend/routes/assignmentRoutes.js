const express = require("express");
const {
    assignCourse,
    listAssignments,
    myAssignments,
    removeAssignment
} = require("../controllers/assignmentController");
const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Mounted at /api/assignments
// Roles: 1 = Admin, 2 = Faculty, 3 = HOD
router.post("/", authenticateUser, allowRoles(1, 3), assignCourse);
router.get("/", authenticateUser, allowRoles(1, 3), listAssignments);
router.get("/mine", authenticateUser, allowRoles(2), myAssignments);
router.delete("/:id", authenticateUser, allowRoles(1, 3), removeAssignment);

module.exports = router;