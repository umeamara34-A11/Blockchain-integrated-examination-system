const express = require("express");
const authenticateUser = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const c = require("../controllers/curriculumAdminController");

const router = express.Router();
// Mounted at /api/curriculum-admin. Admin (1) = all departments, HOD (3) = own department only.
const guard = [authenticateUser, allowRoles(1, 3)];

router.get("/programs", guard, c.listPrograms);
router.get("/programs/:programId/overview", guard, c.programOverview);
router.get("/programs/:programId/export", guard, c.exportCurriculum);
router.post("/programs/:programId/import", guard, c.importCurriculum);
router.post("/programs/:programId/courses", guard, c.createCourse);
router.post("/programs/:programId/plos", guard, c.createPlo);

router.get("/courses/:id", guard, c.getCourse);
router.put("/courses/:id", guard, c.updateCourse);
router.delete("/courses/:id", guard, c.deleteCourse);
router.post("/courses/:courseId/clos", guard, c.createClo);

router.put("/clos/:id", guard, c.updateClo);
router.delete("/clos/:id", guard, c.deleteClo);
router.put("/plos/:id", guard, c.updatePlo);
router.delete("/plos/:id", guard, c.deletePlo);
router.put("/mapping", guard, c.setMapping);

module.exports = router;
