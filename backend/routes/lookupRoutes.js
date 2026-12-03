const express = require("express");
const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const { semesters, invigilators, students, faculty } = require("../controllers/lookupController");

const router = express.Router();
router.get("/semesters", authenticateUser, semesters);
router.get("/invigilators", authenticateUser, allowRoles(1, 4), invigilators);
router.get("/students", authenticateUser, allowRoles(1, 4), students);
router.get("/faculty", authenticateUser, allowRoles(1, 3, 4), faculty);
module.exports = router;
