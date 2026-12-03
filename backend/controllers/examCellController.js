const db = require("../config/db");
const { auditLog } = require("../services/securityService");

// =====================================================
// EXAM CELL / ADMIN MODULE
// Rooms, room allocation, invigilator duty, notifications,
// fee status, roster and exam monitoring.
// =====================================================


// =====================================================
// CREATE A ROOM
// =====================================================

const createRoom = async (req, res) => {
    try {
        const { room_name, building, capacity } = req.body || {};

        if (!room_name || !capacity) {
            return res.status(400).json({
                message: "Room name and capacity are required"
            });
        }

        if (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0) {
            return res.status(400).json({
                message: "Capacity must be a positive whole number"
            });
        }

        const [result] = await db.query(
            `INSERT INTO rooms (room_name, building, capacity)
             VALUES (?, ?, ?)`,
            [room_name, building || null, Number(capacity)]
        );

        res.status(201).json({
            message: "Room created successfully",
            room_id: result.insertId
        });

    } catch (error) {
        console.error("Create room error:", error.message);

        // room_name is unique in the table
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "A room with this name already exists"
            });
        }

        res.status(500).json({
            message: "Failed to create room"
        });
    }
};


// =====================================================
// LIST ALL ROOMS
// =====================================================

const getRooms = async (req, res) => {
    try {
        const [rooms] = await db.query(
            `SELECT room_id, room_name, building, capacity, status
             FROM rooms
             ORDER BY room_name`
        );

        res.status(200).json({
            message: "Rooms retrieved successfully",
            rooms: rooms
        });

    } catch (error) {
        console.error("Get rooms error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve rooms"
        });
    }
};


// =====================================================
// ALLOCATE A ROOM TO AN EXAM
// =====================================================

const assignRoom = async (req, res) => {
    try {
        const { schedule_id } = req.params;
        const { room_id } = req.body || {};

        if (!room_id) {
            return res.status(400).json({
                message: "Room is required"
            });
        }

        // The exam must exist
        const [schedules] = await db.query(
            "SELECT schedule_id FROM exam_schedules WHERE schedule_id = ?",
            [schedule_id]
        );

        if (schedules.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        // The room must exist and be available
        const [rooms] = await db.query(
            `SELECT room_id, room_name, capacity, status
             FROM rooms
             WHERE room_id = ?`,
            [room_id]
        );

        if (rooms.length === 0) {
            return res.status(404).json({
                message: "Room not found"
            });
        }

        const room = rooms[0];

        if (room.status !== "Available") {
            return res.status(400).json({
                message: "This room is not available"
            });
        }

        // Is another exam in this room on the same day at an overlapping time?
        const [clashes] = await db.query(
            `SELECT other.schedule_id
             FROM exam_schedules me
             JOIN exam_schedules other
               ON other.exam_date = me.exam_date
              AND other.schedule_id <> me.schedule_id
              AND other.room_id = ?
              AND other.start_time < me.end_time
              AND other.end_time > me.start_time
             WHERE me.schedule_id = ?`,
            [room_id, schedule_id]
        );

        if (clashes.length > 0) {
            return res.status(409).json({
                message: "This room is already used by another exam at that time"
            });
        }

        // Are there enough seats for the students already registered?
        const [counts] = await db.query(
            `SELECT COUNT(*) AS total
             FROM exam_registrations
             WHERE schedule_id = ? AND status = 'Registered'`,
            [schedule_id]
        );

        if (Number(counts[0].total) > room.capacity) {
            return res.status(409).json({
                message: "The room is too small for the students already registered"
            });
        }

        // Save the room (the old text column is kept in step for older screens)
        await db.query(
            `UPDATE exam_schedules
             SET room_id = ?, room = ?
             WHERE schedule_id = ?`,
            [room_id, room.room_name, schedule_id]
        );

        res.status(200).json({
            message: "Room allocated successfully",
            schedule_id: Number(schedule_id),
            room_id: room.room_id,
            room: room.room_name
        });

    } catch (error) {
        console.error("Assign room error:", error.message);

        res.status(500).json({
            message: "Failed to allocate room"
        });
    }
};


// =====================================================
// ASSIGN AN INVIGILATOR TO AN EXAM
// =====================================================

const assignInvigilator = async (req, res) => {
    try {
        const { schedule_id } = req.params;
        const { invigilator_id } = req.body || {};
        const assigned_by = req.user.user_id;

        if (!invigilator_id) {
            return res.status(400).json({
                message: "Invigilator is required"
            });
        }

        const [schedules] = await db.query(
            "SELECT schedule_id FROM exam_schedules WHERE schedule_id = ?",
            [schedule_id]
        );

        if (schedules.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        // The user must be an active invigilator (role 6)
        const [users] = await db.query(
            `SELECT user_id, full_name
             FROM users
             WHERE user_id = ? AND role_id IN (2, 6) AND status = 'Active'`,
            [invigilator_id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "Active invigilator not found"
            });
        }

        // Already on this exam?
        const [existing] = await db.query(
            `SELECT assignment_id
             FROM invigilator_assignments
             WHERE schedule_id = ? AND invigilator_id = ?`,
            [schedule_id, invigilator_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: "This invigilator is already assigned to this exam"
            });
        }

        // Already on another exam at the same time?
        const [clashes] = await db.query(
            `SELECT other.schedule_id
             FROM invigilator_assignments ia
             JOIN exam_schedules other ON other.schedule_id = ia.schedule_id
             JOIN exam_schedules me ON me.schedule_id = ?
             WHERE ia.invigilator_id = ?
               AND other.schedule_id <> me.schedule_id
               AND other.exam_date = me.exam_date
               AND other.start_time < me.end_time
               AND other.end_time > me.start_time`,
            [schedule_id, invigilator_id]
        );

        if (clashes.length > 0) {
            return res.status(409).json({
                message: "This invigilator already has another exam at that time"
            });
        }

        const [result] = await db.query(
            `INSERT INTO invigilator_assignments
             (schedule_id, invigilator_id, assigned_by)
             VALUES (?, ?, ?)`,
            [schedule_id, invigilator_id, assigned_by]
        );

        res.status(201).json({
            message: "Invigilator assigned successfully",
            assignment_id: result.insertId,
            schedule_id: Number(schedule_id),
            invigilator_id: Number(invigilator_id),
            invigilator_name: users[0].full_name
        });

    } catch (error) {
        console.error("Assign invigilator error:", error.message);

        res.status(500).json({
            message: "Failed to assign invigilator"
        });
    }
};


// =====================================================
// LIST INVIGILATORS OF AN EXAM
// =====================================================

const getInvigilators = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        const [invigilators] = await db.query(
            `SELECT
                ia.assignment_id,
                u.user_id AS invigilator_id,
                u.full_name,
                u.email
             FROM invigilator_assignments ia
             JOIN users u ON u.user_id = ia.invigilator_id
             WHERE ia.schedule_id = ?
             ORDER BY u.full_name`,
            [schedule_id]
        );

        res.status(200).json({
            message: "Invigilators retrieved successfully",
            invigilators: invigilators
        });

    } catch (error) {
        console.error("Get invigilators error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve invigilators"
        });
    }
};


// =====================================================
// REMOVE AN INVIGILATOR FROM AN EXAM
// =====================================================

const removeInvigilator = async (req, res) => {
    try {
        const { schedule_id, invigilator_id } = req.params;

        const [result] = await db.query(
            `DELETE FROM invigilator_assignments
             WHERE schedule_id = ? AND invigilator_id = ?`,
            [schedule_id, invigilator_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Assignment not found"
            });
        }

        res.status(200).json({
            message: "Invigilator removed successfully"
        });

    } catch (error) {
        console.error("Remove invigilator error:", error.message);

        res.status(500).json({
            message: "Failed to remove invigilator"
        });
    }
};


// =====================================================
// ROSTER: STUDENTS REGISTERED FOR AN EXAM
// =====================================================

const getRoster = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        const [exams] = await db.query(
            `SELECT
                es.schedule_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time,
                es.room,
                r.capacity AS room_capacity
             FROM exam_schedules es
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             LEFT JOIN rooms r ON r.room_id = es.room_id
             WHERE es.schedule_id = ?`,
            [schedule_id]
        );

        if (exams.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        // The QR token is not listed here on purpose
        const [students] = await db.query(
            `SELECT
                er.registration_id,
                er.roll_number,
                er.status,
                u.user_id AS student_id,
                u.full_name,
                u.registration_no,
                ar.status AS attendance
             FROM exam_registrations er
             JOIN users u ON u.user_id = er.student_id
             LEFT JOIN attendance_records ar
                ON ar.registration_id = er.registration_id
             WHERE er.schedule_id = ?
             ORDER BY er.roll_number`,
            [schedule_id]
        );

        res.status(200).json({
            message: "Roster retrieved successfully",
            exam: exams[0],
            registered: students.filter(s => s.status === "Registered").length,
            students: students
        });

    } catch (error) {
        console.error("Get roster error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve roster"
        });
    }
};


// =====================================================
// MONITOR ALL EXAMS (upcoming, in progress, completed)
// =====================================================

const getOverview = async (req, res) => {
    try {
        const [exams] = await db.query(
            `SELECT
                es.schedule_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time,
                es.room,
                (SELECT COUNT(*) FROM exam_registrations er
                  WHERE er.schedule_id = es.schedule_id
                    AND er.status = 'Registered') AS registered,
                (SELECT COUNT(*) FROM attendance_records ar
                  WHERE ar.schedule_id = es.schedule_id
                    AND ar.status = 'Present') AS present,
                (SELECT COUNT(*) FROM invigilator_assignments ia
                  WHERE ia.schedule_id = es.schedule_id) AS invigilators,
                CASE
                    WHEN TIMESTAMP(es.exam_date, es.end_time) < NOW() THEN 'Completed'
                    WHEN TIMESTAMP(es.exam_date, es.start_time) <= NOW() THEN 'In progress'
                    ELSE 'Upcoming'
                END AS progress
             FROM exam_schedules es
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             ORDER BY es.exam_date, es.start_time`
        );

        res.status(200).json({
            message: "Exam overview retrieved successfully",
            exams: exams
        });

    } catch (error) {
        console.error("Get overview error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve exam overview"
        });
    }
};


// =====================================================
// NOTIFY STUDENTS AND INVIGILATORS ABOUT AN EXAM
// =====================================================

const notifyAboutSchedule = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        const [exams] = await db.query(
            `SELECT
                es.schedule_id,
                es.room_id,
                es.room,
                p.course_id,
                p.semester_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time
             FROM exam_schedules es
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE es.schedule_id = ?`,
            [schedule_id]
        );

        if (exams.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        const exam = exams[0];

        // Do not announce an exam that has no room yet
        if (!exam.room_id) {
            return res.status(400).json({
                message: "Allocate a room before sending notifications"
            });
        }

        // Students enrolled in this course (and semester, if the paper has one)
        const [students] = await db.query(
            `SELECT student_id
             FROM enrollments
             WHERE course_id = ?
               AND status = 'Enrolled'
               AND (? IS NULL OR semester_id = ?)`,
            [exam.course_id, exam.semester_id, exam.semester_id]
        );

        const [invigilators] = await db.query(
            `SELECT invigilator_id
             FROM invigilator_assignments
             WHERE schedule_id = ?`,
            [schedule_id]
        );

        const details =
            `${exam.course_name} (${exam.course_code}) ${exam.exam_type} exam` +
            ` on ${exam.exam_date}, ${exam.start_time} to ${exam.end_time}, room ${exam.room}.`;

        const rows = [];

        students.forEach(s => {
            rows.push([s.student_id, "Exam schedule", details]);
        });

        invigilators.forEach(i => {
            rows.push([i.invigilator_id, "Invigilation duty", details]);
        });

        if (rows.length > 0) {
            await db.query(
                "INSERT INTO notifications (user_id, title, message) VALUES ?",
                [rows]
            );
            require("../services/mailer").mailUsers(db, rows.map(r => ({ user_id: r[0], title: r[1], message: r[2] })));
        }

        res.status(200).json({
            message: "Notifications sent successfully",
            students_notified: students.length,
            invigilators_notified: invigilators.length
        });

    } catch (error) {
        console.error("Notify error:", error.message);

        res.status(500).json({
            message: "Failed to send notifications"
        });
    }
};


// =====================================================
// SET A STUDENT'S FEE STATUS (simulated payment flag)
// =====================================================

const setFeeStatus = async (req, res) => {
    try {
        const { student_id, semester_id, status } = req.body || {};

        if (!student_id || !semester_id || !status) {
            return res.status(400).json({
                message: "Student, semester and status are required"
            });
        }

        if (!["Paid", "Unpaid", "Waived"].includes(status)) {
            return res.status(400).json({
                message: "Status must be Paid, Unpaid or Waived"
            });
        }

        const [students] = await db.query(
            `SELECT user_id FROM users
             WHERE user_id = ? AND role_id = 5 AND status = 'Active'`,
            [student_id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: "Active student not found"
            });
        }

        const [semesters] = await db.query(
            "SELECT semester_id FROM semesters WHERE semester_id = ?",
            [semester_id]
        );

        if (semesters.length === 0) {
            return res.status(404).json({
                message: "Semester not found"
            });
        }

        await auditLog(req.user.user_id, "FEE_STATUS_SET", "Student", Number(student_id),
            `semester ${semester_id} -> ${status}`, req.ip);
        // Update the existing row, or create one
        const [existing] = await db.query(
            `SELECT fee_id FROM student_fee_status
             WHERE student_id = ? AND semester_id = ?`,
            [student_id, semester_id]
        );

        if (existing.length > 0) {
            await db.query(
                "UPDATE student_fee_status SET status = ? WHERE fee_id = ?",
                [status, existing[0].fee_id]
            );
        } else {
            await db.query(
                `INSERT INTO student_fee_status (student_id, semester_id, status)
                 VALUES (?, ?, ?)`,
                [student_id, semester_id, status]
            );
        }

        res.status(200).json({
            message: "Fee status saved successfully",
            student_id: Number(student_id),
            semester_id: Number(semester_id),
            status: status
        });

    } catch (error) {
        console.error("Set fee status error:", error.message);

        res.status(500).json({
            message: "Failed to save fee status"
        });
    }
};


// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
    createRoom,
    getRooms,
    assignRoom,
    assignInvigilator,
    getInvigilators,
    removeInvigilator,
    getRoster,
    getOverview,
    notifyAboutSchedule,
    setFeeStatus
};
