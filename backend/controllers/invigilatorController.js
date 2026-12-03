const crypto = require("crypto");
const db = require("../config/db");
const { recordOnLedger, verifyChain } = require("../services/securityService");

// =====================================================
// INVIGILATOR MODULE
// Duty list, QR attendance, closing the exam, attendance report.
// =====================================================

// The fingerprint of one attendance record.
// If anyone edits the record later, this value no longer matches.
const makeAttendanceHash = (row) =>
    crypto
        .createHash("sha256")
        .update(
            [
                row.registration_id,
                row.schedule_id,
                row.student_id,
                row.invigilator_id,
                row.status,
                row.marked_at_text
            ].join("|")
        )
        .digest("hex");

// Is this invigilator assigned to this exam?
const isAssigned = async (schedule_id, invigilator_id) => {
    const [rows] = await db.query(
        `SELECT assignment_id
         FROM invigilator_assignments
         WHERE schedule_id = ? AND invigilator_id = ?`,
        [schedule_id, invigilator_id]
    );

    return rows.length > 0;
};


// =====================================================
// MY EXAM DUTIES
// =====================================================

const getMyDuties = async (req, res) => {
    try {
        const invigilator_id = req.user.user_id;

        const [duties] = await db.query(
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
                    AND ar.status = 'Present') AS present
             FROM invigilator_assignments ia
             JOIN exam_schedules es ON es.schedule_id = ia.schedule_id
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE ia.invigilator_id = ?
             ORDER BY es.exam_date, es.start_time`,
            [invigilator_id]
        );

        res.status(200).json({
            message: "Duties retrieved successfully",
            duties: duties
        });

    } catch (error) {
        console.error("Get duties error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve duties"
        });
    }
};


// =====================================================
// STUDENTS OF ONE EXAM (the QR token is not shown)
// =====================================================

const getExamStudents = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        if (!(await isAssigned(schedule_id, req.user.user_id))) {
            return res.status(403).json({
                message: "You are not assigned to this exam"
            });
        }

        const [students] = await db.query(
            `SELECT
                er.registration_id,
                er.roll_number,
                u.full_name,
                u.registration_no,
                ar.status AS attendance,
                DATE_FORMAT(ar.marked_at, '%Y-%m-%d %H:%i:%s') AS marked_at
             FROM exam_registrations er
             JOIN users u ON u.user_id = er.student_id
             LEFT JOIN attendance_records ar
                ON ar.registration_id = er.registration_id
             WHERE er.schedule_id = ? AND er.status = 'Registered'
             ORDER BY er.roll_number`,
            [schedule_id]
        );

        res.status(200).json({
            message: "Students retrieved successfully",
            students: students
        });

    } catch (error) {
        console.error("Get exam students error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve students"
        });
    }
};


// =====================================================
// SCAN A STUDENT'S QR CODE AND MARK THEM PRESENT
// =====================================================

const scanStudent = async (req, res) => {

    let connection;

    try {
        const invigilator_id = req.user.user_id;
        const { schedule_id, qr_token } = req.body || {};

        if (!schedule_id || !qr_token) {
            return res.status(400).json({
                message: "Exam and QR code are required"
            });
        }

        // Rule 1: the invigilator must be on duty for this exam
        if (!(await isAssigned(schedule_id, invigilator_id))) {
            return res.status(403).json({
                message: "You are not assigned to this exam"
            });
        }

        // Rule 2: attendance is open from 30 minutes before the start until the end
        const [times] = await db.query(
            `SELECT
                (TIMESTAMPDIFF(MINUTE, NOW(), TIMESTAMP(exam_date, start_time)) <= 30) AS opened,
                (TIMESTAMP(exam_date, end_time) >= NOW()) AS not_ended
             FROM exam_schedules
             WHERE schedule_id = ?`,
            [schedule_id]
        );

        if (times.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        if (!times[0].not_ended) {
            return res.status(409).json({
                message: "The exam has ended. Attendance is closed"
            });
        }

        if (!times[0].opened) {
            return res.status(409).json({
                message: "Attendance is not open yet. It opens 30 minutes before the exam"
            });
        }

        // Rule 3: the QR code must belong to a real registration
        const [registrations] = await db.query(
            `SELECT
                er.registration_id,
                er.student_id,
                er.schedule_id,
                er.roll_number,
                er.status,
                u.full_name,
                u.registration_no
             FROM exam_registrations er
             JOIN users u ON u.user_id = er.student_id
             WHERE er.qr_token = ?`,
            [String(qr_token)]
        );

        if (registrations.length === 0) {
            return res.status(404).json({
                message: "QR code not recognised"
            });
        }

        const registration = registrations[0];

        // Rule 4: it must be for this exam and still active
        if (Number(registration.schedule_id) !== Number(schedule_id)) {
            return res.status(400).json({
                message: "This QR code is for a different exam"
            });
        }

        if (registration.status !== "Registered") {
            return res.status(400).json({
                message: "This registration was cancelled"
            });
        }

        // Rule 5: the student must not be marked already
        const [existing] = await db.query(
            "SELECT attendance_id FROM attendance_records WHERE registration_id = ?",
            [registration.registration_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: "Attendance is already marked for this student"
            });
        }

        // Save the record, its hash and the ledger entry together
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [inserted] = await connection.query(
            `INSERT INTO attendance_records
             (registration_id, schedule_id, invigilator_id, status)
             VALUES (?, ?, ?, 'Present')`,
            [registration.registration_id, schedule_id, invigilator_id]
        );

        const attendance_id = inserted.insertId;

        const [saved] = await connection.query(
            `SELECT DATE_FORMAT(marked_at, '%Y-%m-%d %H:%i:%s') AS marked_at_text
             FROM attendance_records
             WHERE attendance_id = ?`,
            [attendance_id]
        );

        const attendance_hash = makeAttendanceHash({
            registration_id: registration.registration_id,
            schedule_id: Number(schedule_id),
            student_id: registration.student_id,
            invigilator_id: invigilator_id,
            status: "Present",
            marked_at_text: saved[0].marked_at_text
        });

        const tx_id = await recordOnLedger(
            connection, attendance_id, attendance_hash, invigilator_id, "Attendance"
        );

        await connection.query(
            `UPDATE attendance_records
             SET attendance_hash = ?, blockchain_tx_id = ?
             WHERE attendance_id = ?`,
            [attendance_hash, tx_id, attendance_id]
        );

        await connection.commit();

        res.status(201).json({
            message: "Attendance marked successfully",
            attendance_id: attendance_id,
            student: registration.full_name,
            registration_no: registration.registration_no,
            roll_number: registration.roll_number,
            status: "Present",
            marked_at: saved[0].marked_at_text
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        // Two scans at the same moment: the table allows one record per registration
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Attendance is already marked for this student"
            });
        }

        console.error("Scan error:", error.message);

        res.status(500).json({
            message: "Failed to mark attendance"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// =====================================================
// CLOSE THE EXAM: everyone not scanned becomes Absent
// =====================================================

const closeExam = async (req, res) => {

    let connection;

    try {
        const invigilator_id = req.user.user_id;
        const { schedule_id } = req.params;

        if (!(await isAssigned(schedule_id, invigilator_id))) {
            return res.status(403).json({
                message: "You are not assigned to this exam"
            });
        }

        // Only after the exam has ended
        const [times] = await db.query(
            `SELECT (TIMESTAMP(exam_date, end_time) < NOW()) AS ended
             FROM exam_schedules
             WHERE schedule_id = ?`,
            [schedule_id]
        );

        if (times.length === 0) {
            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        if (!times[0].ended) {
            return res.status(409).json({
                message: "The exam has not ended yet"
            });
        }

        // Registered students with no attendance record
        const [missing] = await db.query(
            `SELECT er.registration_id, er.student_id
             FROM exam_registrations er
             WHERE er.schedule_id = ?
               AND er.status = 'Registered'
               AND NOT EXISTS (
                    SELECT 1 FROM attendance_records ar
                    WHERE ar.registration_id = er.registration_id
               )`,
            [schedule_id]
        );

        connection = await db.getConnection();
        await connection.beginTransaction();

        for (const student of missing) {
            const [inserted] = await connection.query(
                `INSERT INTO attendance_records
                 (registration_id, schedule_id, invigilator_id, status)
                 VALUES (?, ?, ?, 'Absent')`,
                [student.registration_id, schedule_id, invigilator_id]
            );

            const [saved] = await connection.query(
                `SELECT DATE_FORMAT(marked_at, '%Y-%m-%d %H:%i:%s') AS marked_at_text
                 FROM attendance_records
                 WHERE attendance_id = ?`,
                [inserted.insertId]
            );

            const attendance_hash = makeAttendanceHash({
                registration_id: student.registration_id,
                schedule_id: Number(schedule_id),
                student_id: student.student_id,
                invigilator_id: invigilator_id,
                status: "Absent",
                marked_at_text: saved[0].marked_at_text
            });

            const tx_id = await recordOnLedger(
                connection, inserted.insertId, attendance_hash, invigilator_id, "Attendance"
            );

            await connection.query(
                `UPDATE attendance_records
                 SET attendance_hash = ?, blockchain_tx_id = ?
                 WHERE attendance_id = ?`,
                [attendance_hash, tx_id, inserted.insertId]
            );
        }

        await connection.commit();

        res.status(200).json({
            message: "Exam closed successfully",
            marked_absent: missing.length
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This exam is already being closed. Please check the report."
            });
        }
        console.error("Close exam error:", error.message);

        res.status(500).json({
            message: "Failed to close the exam"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// =====================================================
// ATTENDANCE REPORT (invigilator on duty, Exam Cell, Admin)
// =====================================================

const getAttendanceReport = async (req, res) => {
    try {
        const { schedule_id } = req.params;

        if ([2, 6].includes(req.user.role_id) && !(await isAssigned(schedule_id, req.user.user_id))) {
            return res.status(403).json({
                message: "You are not assigned to this exam"
            });
        }

        const [exams] = await db.query(
            `SELECT
                es.schedule_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time,
                es.room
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

        const [students] = await db.query(
            `SELECT
                er.roll_number,
                u.full_name,
                u.registration_no,
                ar.attendance_id,
                ar.status AS attendance,
                DATE_FORMAT(ar.marked_at, '%Y-%m-%d %H:%i:%s') AS marked_at
             FROM exam_registrations er
             JOIN users u ON u.user_id = er.student_id
             LEFT JOIN attendance_records ar
                ON ar.registration_id = er.registration_id
             WHERE er.schedule_id = ? AND er.status = 'Registered'
             ORDER BY er.roll_number`,
            [schedule_id]
        );

        res.status(200).json({
            message: "Attendance report retrieved successfully",
            exam: exams[0],
            summary: {
                registered: students.length,
                present: students.filter(s => s.attendance === "Present").length,
                absent: students.filter(s => s.attendance === "Absent").length,
                not_marked: students.filter(s => !s.attendance).length
            },
            students: students
        });

    } catch (error) {
        console.error("Attendance report error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve attendance report"
        });
    }
};


// =====================================================
// VERIFY ONE ATTENDANCE RECORD (has it been changed?)
// =====================================================

const verifyAttendance = async (req, res) => {
    try {
        const { attendance_id } = req.params;

        const [rows] = await db.query(
            `SELECT
                ar.attendance_id,
                ar.registration_id,
                ar.schedule_id,
                ar.invigilator_id,
                ar.status,
                ar.attendance_hash,
                er.student_id,
                DATE_FORMAT(ar.marked_at, '%Y-%m-%d %H:%i:%s') AS marked_at_text
             FROM attendance_records ar
             JOIN exam_registrations er ON er.registration_id = ar.registration_id
             WHERE ar.attendance_id = ?`,
            [attendance_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Attendance record not found"
            });
        }

        const record = rows[0];

        if ([2, 6].includes(req.user.role_id) && !(await isAssigned(record.schedule_id, req.user.user_id))) {
            return res.status(403).json({
                message: "You are not assigned to this exam"
            });
        }

        const [ledger] = await db.query(
            `SELECT document_hash
             FROM blockchain_transactions
             WHERE reference_id = ? AND document_type = 'Attendance'`,
            [attendance_id]
        );

        const chain = await verifyChain(db);

        const checks = {
            record_matches_its_hash: record.attendance_hash === makeAttendanceHash(record),
            ledger_record_present: ledger.length > 0,
            ledger_hash_matches: ledger.length > 0 &&
                ledger.every(l => l.document_hash === record.attendance_hash),
            ledger_chain_intact: chain.intact
        };

        res.status(200).json({
            message: "Attendance record checked",
            attendance_id: Number(attendance_id),
            status: record.status,
            verified: Object.values(checks).every(v => v === true),
            checks: checks
        });

    } catch (error) {
        console.error("Verify attendance error:", error.message);

        res.status(500).json({
            message: "Failed to verify attendance"
        });
    }
};


// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
    getMyDuties,
    getExamStudents,
    scanStudent,
    closeExam,
    getAttendanceReport,
    verifyAttendance
};
