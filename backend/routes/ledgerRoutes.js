const express = require("express");

const {
    getBlocks,
    verifyLedger,
    getAuditLogs,
    exportAuditLogs,
    auditSummary
} = require("../controllers/ledgerController");

const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// These routes are added under /api
// Roles: 1 = Admin, 3 = HOD, 4 = Exam Cell

// Ledger (hash chain)
router.get("/ledger/blocks", authenticateUser, allowRoles(1, 3, 4), getBlocks);
router.get("/ledger/verify", authenticateUser, allowRoles(1, 3, 4), verifyLedger);

// Audit trail (Admin only)
router.get("/audit-logs", authenticateUser, allowRoles(1), getAuditLogs);
router.get("/audit-logs/export", authenticateUser, allowRoles(1), exportAuditLogs);
router.get("/audit-logs/summary", authenticateUser, allowRoles(1), auditSummary);

module.exports = router;
