const express = require("express");
const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const { getMyNotifications, markRead, getAlignmentReport } = require("../controllers/validationController");
const { listCourses, getCourse, listPlos } = require("../controllers/curriculumController");
const { verifyPaper, downloadPaper } = require("../controllers/securityController");
const { publicVerifyRoute, publicMarksheetRoute } = require("../controllers/publicController");

const router = express.Router();

// notifications and CLO/PLO report
router.get("/notifications", authenticateUser, getMyNotifications);
router.patch("/notifications/:id/read", authenticateUser, markRead);
router.get("/papers/:paper_id/report", authenticateUser, allowRoles(2, 3), getAlignmentReport);

// curriculum (read only): admin, faculty, HOD, exam cell
router.get("/curriculum/courses", authenticateUser, allowRoles(1, 2, 3, 4), listCourses);
router.get("/curriculum/courses/:id", authenticateUser, allowRoles(1, 2, 3, 4), getCourse);
router.get("/curriculum/plos", authenticateUser, allowRoles(1, 2, 3, 4), listPlos);

// paper integrity check: file hash, signatures and ledger
router.get("/papers/:paper_id/verify", authenticateUser, allowRoles(1, 2, 3, 4), verifyPaper);

// open the stored PDF (decrypted, only if unchanged): own faculty, HOD, Exam Cell, admin
router.get("/papers/:paper_id/download", authenticateUser, allowRoles(2, 3, 4), downloadPaper);

// public verification, no login: upload a PDF and compare it with the ledger
router.post("/public/verify", publicVerifyRoute);
router.get("/public/marksheet/:code", publicMarksheetRoute);

module.exports = router;
