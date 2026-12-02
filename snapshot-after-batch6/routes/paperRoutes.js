const express = require("express");

const {
    submitPaper,
    getPendingPapers,
    getApprovedPapers,
    reviewPaper,
    getMyPapers
} = require("../controllers/paperController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");
const { cleanupFailedUpload, requirePdfContent } = require("../middleware/pdfCheck");

const router = express.Router();


// =====================================================
// FACULTY: SUBMIT EXAMINATION PAPER WITH PDF
// =====================================================

router.post(
    "/submit",
    authenticateUser,
    allowRoles(2),
    cleanupFailedUpload,
    upload.single("paper"),
    requirePdfContent,
    submitPaper
);


// =====================================================
// FACULTY: VIEW OWN SUBMITTED PAPERS
// =====================================================

router.get(
    "/my-papers",
    authenticateUser,
    allowRoles(2),
    getMyPapers
);


// =====================================================
// HOD: VIEW PENDING EXAMINATION PAPERS
// =====================================================

router.get(
    "/pending",
    authenticateUser,
    allowRoles(3),
    getPendingPapers
);


// =====================================================
// EXAM CELL: VIEW APPROVED EXAMINATION PAPERS
// =====================================================

router.get(
    "/approved",
    authenticateUser,
    allowRoles(4),
    getApprovedPapers
);


// =====================================================
// HOD: APPROVE OR REJECT EXAMINATION PAPER
// =====================================================

router.patch(
    "/review/:paper_id",
    authenticateUser,
    allowRoles(3),
    reviewPaper
);


module.exports = router;