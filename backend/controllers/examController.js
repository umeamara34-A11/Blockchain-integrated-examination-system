const db = require("../config/db");
const { auditLog, verifyPaperIntegrity } = require("../services/securityService");

// =====================================================
// EXAM CELL: CREATE EXAM SCHEDULE
// =====================================================

const createExamSchedule = async (req, res) => {
    try {
        const {
            paper_id,
            exam_date,
            start_time,
            end_time,
            room
        } = req.body || {};

        // Get Exam Cell user ID from JWT
        const created_by = req.user.user_id;

        // Check required fields
        if (
            !paper_id ||
            !exam_date ||
            !start_time ||
            !end_time ||
            !room
        ) {
            return res.status(400).json({
                message: "All exam schedule details are required"
            });
        }

        // Check if paper exists and is approved
        const [papers] = await db.query(
            `SELECT
                paper_id,
                course_code,
                course_name,
                status
             FROM faculty_exam_papers
             WHERE paper_id = ?
             AND status = 'Approved'`,
            [paper_id]
        );

        if (papers.length === 0) {
            return res.status(404).json({
                message: "Approved examination paper not found"
            });
        }

        // Check if this paper is already scheduled
        const [existingSchedule] = await db.query(
            `SELECT schedule_id
             FROM exam_schedules
             WHERE paper_id = ?`,
            [paper_id]
        );

        if (existingSchedule.length > 0) {
            return res.status(409).json({
                message: "This examination paper is already scheduled"
            });
        }

        // The paper must pass every security check before it can be scheduled
        const integrity = await verifyPaperIntegrity(paper_id);
        if (!integrity || !integrity.verified) {
            return res.status(409).json({
                message: "This paper failed its security check and cannot be scheduled"
            });
        }

        // Check valid time
        const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(String(exam_date)) && !isNaN(Date.parse(exam_date));
        const timeOk = (t) => /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(String(t));
        if (!dateOk || !timeOk(start_time) || !timeOk(end_time)) {
            return res.status(400).json({
                message: "Use date YYYY-MM-DD and time HH:MM (24 hour)"
            });
        }
        if (start_time >= end_time) {
            return res.status(400).json({
                message: "End time must be after start time"
            });
        }

        // Create exam schedule
        const [result] = await db.query(
            `INSERT INTO exam_schedules
            (
                paper_id,
                exam_date,
                start_time,
                end_time,
                room,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                paper_id,
                exam_date,
                start_time,
                end_time,
                room,
                created_by
            ]
        );

        await auditLog(created_by, "EXAM_SCHEDULED", "Schedule", result.insertId,
            `paper ${paper_id} on ${exam_date} ${start_time}-${end_time}`, req.ip);
        res.status(201).json({
            message: "Exam scheduled successfully",
            schedule_id: result.insertId,
            paper_id: Number(paper_id),
            exam_date: exam_date,
            start_time: start_time,
            end_time: end_time,
            room: room,
            created_by: created_by
        });

    } catch (error) {
        console.error("Create exam schedule error:", error.message);

        res.status(500).json({
            message: "Failed to create exam schedule"
        });
    }
};


// =====================================================
// EXAM CELL: VIEW ALL EXAM SCHEDULES
// =====================================================

const getExamSchedules = async (req, res) => {
    try {

        const [schedules] = await db.query(
            `SELECT
                es.schedule_id,
                es.paper_id,
                fep.course_code,
                fep.course_name,
                fep.semester_id,
                fep.exam_type,
                fep.total_marks,
                es.exam_date,
                es.start_time,
                es.end_time,
                es.room,
                es.created_by,
                es.created_at
             FROM exam_schedules es
             INNER JOIN faculty_exam_papers fep
                ON es.paper_id = fep.paper_id
             ORDER BY es.exam_date ASC, es.start_time ASC`
        );

        res.status(200).json({
            message: "Exam schedules retrieved successfully",
            schedules: schedules
        });

    } catch (error) {
        console.error("Get exam schedules error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve exam schedules"
        });
    }
};


// =====================================================
// EXAM CELL: VIEW SINGLE EXAM SCHEDULE
// =====================================================

const getExamScheduleById = async (req, res) => {
    try {

        const { schedule_id } = req.params;

        const [schedules] = await db.query(
            `SELECT
                es.schedule_id,
                es.paper_id,
                fep.course_code,
                fep.course_name,
                fep.semester_id,
                fep.exam_type,
                fep.total_marks,
                es.exam_date,
                es.start_time,
                es.end_time,
                es.room,
                es.created_by,
                es.created_at
             FROM exam_schedules es
             INNER JOIN faculty_exam_papers fep
                ON es.paper_id = fep.paper_id
             WHERE es.schedule_id = ?`,
            [schedule_id]
        );

        if (schedules.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        res.status(200).json({
            message: "Exam schedule retrieved successfully",
            schedule: schedules[0]
        });

    } catch (error) {
        console.error("Get exam schedule error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve exam schedule"
        });
    }
};


// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
    createExamSchedule,
    getExamSchedules,
    getExamScheduleById
};