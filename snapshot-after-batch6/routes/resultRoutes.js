const express = require("express");

const {
    createStudentResult,
    getMyResults
} = require("../controllers/resultController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// =====================================================
// EXAM CELL: ENTER STUDENT RESULT
// =====================================================

router.post(
    "/",
    authenticateUser,
    allowRoles(4),
    createStudentResult
);

// =====================================================
// STUDENT: VIEW OWN RESULTS
// =====================================================

router.get(
    "/my-results",
    authenticateUser,
    allowRoles(5),
    getMyResults
);

module.exports = router;