const express = require("express");
const r = require("../controllers/resultController");
const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();
const auth = authenticateUser;

// Exam Cell enters marks (Draft); list for Exam Cell, HOD (own department) and admin
router.post("/", auth, allowRoles(4), r.createStudentResult);
router.get("/", auth, allowRoles(1, 3, 4), r.listResults);

// workflow: Exam Cell submits -> HOD approves/rejects -> Exam Cell publishes
router.post("/submit", auth, allowRoles(4), r.submitResults);
router.post("/publish", auth, allowRoles(4), r.publishResults);
router.post("/:id/approve", auth, allowRoles(3), r.approveResult);
router.post("/:id/reject", auth, allowRoles(3), r.rejectResult);

// student
router.get("/my-results", auth, allowRoles(5), r.getMyResults);
router.get("/my-marksheets", auth, allowRoles(5), r.getMyMarksheets);

// marksheets
router.post("/marksheets/generate", auth, allowRoles(4), r.generateMarksheets);
router.get("/marksheets", auth, allowRoles(1, 4), r.listMarksheetStatus);
router.get("/marksheets/:id/pdf", auth, allowRoles(1, 4, 5), r.downloadMarksheet);

module.exports = router;
