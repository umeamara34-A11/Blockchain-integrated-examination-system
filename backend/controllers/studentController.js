const db = require("../config/db");

// =====================================================
// STUDENT: VIEW EXAM SCHEDULES
// =====================================================

const getStudentExamSchedules = async (req, res) => {
    try {
        const [schedules] = await db.query(
            `SELECT
                es.schedule_id,
                es.paper_id,
                p.course_code,
                p.course_name,
                p.semester_id,
                p.exam_type,
                p.total_marks,
                es.exam_date,
                es.start_time,
                es.end_time,
                es.room
             FROM exam_schedules es
             INNER JOIN faculty_exam_papers p
                ON es.paper_id = p.paper_id
             WHERE p.status = 'Approved'
             ORDER BY es.exam_date ASC, es.start_time ASC`
        );

        res.status(200).json({
            message: "Exam schedules retrieved successfully",
            schedules: schedules
        });

    } catch (error) {
        console.error(
            "Get student exam schedules error:",
            error.message
        );

        res.status(500).json({
            message: "Failed to retrieve exam schedules"
        });
    }
};


// =====================================================
// EXPORT
// =====================================================

module.exports = {
    getStudentExamSchedules
};