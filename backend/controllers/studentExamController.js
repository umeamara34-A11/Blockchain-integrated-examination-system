const crypto = require("crypto");
const db = require("../config/db");

// =====================================================
// STUDENT MODULE
// Courses, enrollment, exam registration, roll number slip.
// =====================================================


// =====================================================
// LIST COURSES THE STUDENT CAN ENROLL IN
// =====================================================

const getAvailableCourses = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        const [students] = await db.query(
            "SELECT program_id FROM users WHERE user_id = ?",
            [student_id]
        );

        // A student with a program sees that program's courses. Otherwise all courses.
        const program_id = students.length > 0 ? students[0].program_id : null;

        const [courses] = await db.query(
            `SELECT course_id, course_code, course_name, credit_hours
             FROM courses
             WHERE (? IS NULL OR program_id = ?)
             ORDER BY course_code`,
            [program_id, program_id]
        );

        res.status(200).json({
            message: "Courses retrieved successfully",
            courses: courses
        });

    } catch (error) {
        console.error("Get available courses error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve courses"
        });
    }
};


// =====================================================
// ENROLL IN A COURSE (for the active semester)
// =====================================================

const enrollInCourse = async (req, res) => {
    try {
        const student_id = req.user.user_id;
        const { course_id } = req.body || {};

        if (!course_id) {
            return res.status(400).json({
                message: "Course is required"
            });
        }

        const [courses] = await db.query(
            "SELECT course_id, program_id FROM courses WHERE course_id = ?",
            [course_id]
        );

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Course not found"
            });
        }

        // Eligibility: the course must belong to the student's program
        const [students] = await db.query(
            "SELECT program_id FROM users WHERE user_id = ?",
            [student_id]
        );

        if (students[0].program_id && students[0].program_id !== courses[0].program_id) {
            return res.status(403).json({
                message: "This course is not part of your program"
            });
        }

        // Enrollment is only open for the active semester
        const [semesters] = await db.query(
            `SELECT semester_id, semester_name
             FROM semesters
             WHERE status = 'Active'
             ORDER BY start_date DESC
             LIMIT 1`
        );

        if (semesters.length === 0) {
            return res.status(400).json({
                message: "Enrollment is closed. There is no active semester"
            });
        }

        const semester = semesters[0];

        const [existing] = await db.query(
            `SELECT enrollment_id, status
             FROM enrollments
             WHERE student_id = ? AND course_id = ? AND semester_id = ?`,
            [student_id, course_id, semester.semester_id]
        );

        if (existing.length > 0) {
            if (existing[0].status === "Enrolled") {
                return res.status(409).json({
                    message: "You are already enrolled in this course"
                });
            }

            if (existing[0].status === "Completed") {
                return res.status(409).json({
                    message: "You have already completed this course"
                });
            }

            // The student dropped it earlier, so enroll again
            await db.query(
                "UPDATE enrollments SET status = 'Enrolled' WHERE enrollment_id = ?",
                [existing[0].enrollment_id]
            );

            return res.status(200).json({
                message: "Enrolled again successfully",
                enrollment_id: existing[0].enrollment_id,
                semester: semester.semester_name
            });
        }

        const [result] = await db.query(
            `INSERT INTO enrollments (student_id, course_id, semester_id)
             VALUES (?, ?, ?)`,
            [student_id, course_id, semester.semester_id]
        );

        res.status(201).json({
            message: "Enrolled successfully",
            enrollment_id: result.insertId,
            semester: semester.semester_name
        });

    } catch (error) {
        console.error("Enroll error:", error.message);

        res.status(500).json({
            message: "Failed to enroll"
        });
    }
};


// =====================================================
// VIEW MY ENROLLMENTS
// =====================================================

const getMyEnrollments = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        const [enrollments] = await db.query(
            `SELECT
                e.enrollment_id,
                e.course_id,
                c.course_code,
                c.course_name,
                c.credit_hours,
                s.semester_name,
                e.status
             FROM enrollments e
             JOIN courses c ON c.course_id = e.course_id
             JOIN semesters s ON s.semester_id = e.semester_id
             WHERE e.student_id = ?
             ORDER BY s.start_date DESC, c.course_code`,
            [student_id]
        );

        res.status(200).json({
            message: "Enrollments retrieved successfully",
            enrollments: enrollments
        });

    } catch (error) {
        console.error("Get enrollments error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve enrollments"
        });
    }
};


// =====================================================
// DROP A COURSE
// =====================================================

const dropEnrollment = async (req, res) => {
    try {
        const student_id = req.user.user_id;
        const { enrollment_id } = req.params;

        const [enrollments] = await db.query(
            `SELECT enrollment_id, course_id, semester_id, status
             FROM enrollments
             WHERE enrollment_id = ? AND student_id = ?`,
            [enrollment_id, student_id]
        );

        if (enrollments.length === 0) {
            return res.status(404).json({
                message: "Enrollment not found"
            });
        }

        const enrollment = enrollments[0];

        if (enrollment.status !== "Enrolled") {
            return res.status(400).json({
                message: "Only an active enrollment can be dropped"
            });
        }

        // A student with a live exam registration must cancel it first
        const [registrations] = await db.query(
            `SELECT er.registration_id
             FROM exam_registrations er
             JOIN exam_schedules es ON es.schedule_id = er.schedule_id
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE er.student_id = ?
               AND er.status = 'Registered'
               AND p.course_id = ?
               AND (p.semester_id IS NULL OR p.semester_id = ?)`,
            [student_id, enrollment.course_id, enrollment.semester_id]
        );

        if (registrations.length > 0) {
            return res.status(409).json({
                message: "Cancel your exam registration for this course first"
            });
        }

        await db.query(
            "UPDATE enrollments SET status = 'Dropped' WHERE enrollment_id = ?",
            [enrollment_id]
        );

        res.status(200).json({
            message: "Course dropped successfully"
        });

    } catch (error) {
        console.error("Drop enrollment error:", error.message);

        res.status(500).json({
            message: "Failed to drop course"
        });
    }
};


// =====================================================
// VIEW EXAMS FOR MY COURSES
// =====================================================

const getMyExams = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        const [exams] = await db.query(
            `SELECT
                es.schedule_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                p.total_marks,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time,
                es.room,
                er.registration_id,
                er.roll_number,
                er.status AS registration_status
             FROM enrollments e
             JOIN faculty_exam_papers p
                ON p.course_id = e.course_id
               AND (p.semester_id IS NULL OR p.semester_id = e.semester_id)
             JOIN exam_schedules es ON es.paper_id = p.paper_id
             LEFT JOIN exam_registrations er
                ON er.schedule_id = es.schedule_id
               AND er.student_id = e.student_id
             WHERE e.student_id = ?
               AND e.status = 'Enrolled'
               AND p.status IN ('Approved', 'Scheduled')
             ORDER BY es.exam_date, es.start_time`,
            [student_id]
        );

        res.status(200).json({
            message: "Exams retrieved successfully",
            exams: exams
        });

    } catch (error) {
        console.error("Get my exams error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve exams"
        });
    }
};


// =====================================================
// REGISTER FOR AN EXAM (creates the roll number and QR token)
// =====================================================

const registerForExam = async (req, res) => {

    let connection;

    try {
        const student_id = req.user.user_id;
        const { schedule_id } = req.body || {};

        if (!schedule_id) {
            return res.status(400).json({
                message: "Exam schedule is required"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Lock this exam so two students cannot get the same roll number
        const [locked] = await connection.query(
            "SELECT schedule_id FROM exam_schedules WHERE schedule_id = ? FOR UPDATE",
            [schedule_id]
        );

        if (locked.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Exam schedule not found"
            });
        }

        const [exams] = await connection.query(
            `SELECT
                es.schedule_id,
                es.room_id,
                p.course_id,
                p.semester_id,
                p.course_code,
                (es.exam_date >= CURDATE()) AS not_past
             FROM exam_schedules es
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE es.schedule_id = ?
               AND p.status IN ('Approved', 'Scheduled')`,
            [schedule_id]
        );

        if (exams.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "This exam is not open for registration"
            });
        }

        const exam = exams[0];

        // Rule 1: the exam must not be in the past
        if (!exam.not_past) {
            await connection.rollback();

            return res.status(400).json({
                message: "The exam date has already passed"
            });
        }

        // Rule 2: the student must be enrolled in the course
        const [enrollments] = await connection.query(
            `SELECT enrollment_id, semester_id
             FROM enrollments
             WHERE student_id = ?
               AND course_id = ?
               AND status = 'Enrolled'
               AND (? IS NULL OR semester_id = ?)`,
            [student_id, exam.course_id, exam.semester_id, exam.semester_id]
        );

        if (enrollments.length === 0) {
            await connection.rollback();

            return res.status(403).json({
                message: "You are not enrolled in this course"
            });
        }

        // Rule 3: fees must be paid or waived for that semester
        const [fees] = await connection.query(
            `SELECT status
             FROM student_fee_status
             WHERE student_id = ? AND semester_id = ?
             ORDER BY fee_id DESC
             LIMIT 1`,
            [student_id, enrollments[0].semester_id]
        );

        const feeStatus = fees.length > 0 ? fees[0].status : "Unpaid";

        if (feeStatus !== "Paid" && feeStatus !== "Waived") {
            await connection.rollback();

            return res.status(403).json({
                message: "Your fee is not cleared. Please contact the Exam Cell"
            });
        }

        // Rule 4: not registered already
        const [existing] = await connection.query(
            `SELECT registration_id, roll_number, qr_token, status
             FROM exam_registrations
             WHERE student_id = ? AND schedule_id = ?`,
            [student_id, schedule_id]
        );

        if (existing.length > 0 && existing[0].status === "Registered") {
            await connection.rollback();

            return res.status(409).json({
                message: "You are already registered for this exam"
            });
        }

        // Rule 5: the room must have a free seat
        if (exam.room_id) {
            const [rooms] = await connection.query(
                "SELECT capacity FROM rooms WHERE room_id = ?",
                [exam.room_id]
            );

            const [taken] = await connection.query(
                `SELECT COUNT(*) AS total
                 FROM exam_registrations
                 WHERE schedule_id = ? AND status = 'Registered'`,
                [schedule_id]
            );

            if (Number(taken[0].total) >= rooms[0].capacity) {
                await connection.rollback();

                return res.status(409).json({
                    message: "The exam room is full"
                });
            }
        }

        // A student who cancelled earlier gets the same roll number back
        if (existing.length > 0) {
            await connection.query(
                "UPDATE exam_registrations SET status = 'Registered' WHERE registration_id = ?",
                [existing[0].registration_id]
            );

            await connection.commit();

            return res.status(200).json({
                message: "Registered again successfully",
                registration_id: existing[0].registration_id,
                roll_number: existing[0].roll_number
            });
        }

        // New roll number: course code, exam number and a running number.
        // Cancelled rows are counted too, so a number is never reused.
        const [counts] = await connection.query(
            "SELECT COUNT(*) AS total FROM exam_registrations WHERE schedule_id = ?",
            [schedule_id]
        );

        const running = String(Number(counts[0].total) + 1).padStart(3, "0");
        const roll_number = `${exam.course_code}-${schedule_id}-${running}`;

        // The QR token is a random value that only this registration has
        const qr_token = crypto.randomBytes(24).toString("hex");

        const [result] = await connection.query(
            `INSERT INTO exam_registrations
             (student_id, schedule_id, roll_number, qr_token)
             VALUES (?, ?, ?, ?)`,
            [student_id, schedule_id, roll_number, qr_token]
        );

        await connection.commit();

        res.status(201).json({
            message: "Registered successfully",
            registration_id: result.insertId,
            roll_number: roll_number
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Exam registration error:", error.message);

        res.status(500).json({
            message: "Failed to register for the exam"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// =====================================================
// VIEW MY EXAM REGISTRATIONS
// =====================================================

const getMyRegistrations = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        const [registrations] = await db.query(
            `SELECT
                er.registration_id,
                er.roll_number,
                er.status,
                es.schedule_id,
                p.course_code,
                p.course_name,
                p.exam_type,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time,
                es.room
             FROM exam_registrations er
             JOIN exam_schedules es ON es.schedule_id = er.schedule_id
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE er.student_id = ?
             ORDER BY es.exam_date, es.start_time`,
            [student_id]
        );

        res.status(200).json({
            message: "Registrations retrieved successfully",
            registrations: registrations
        });

    } catch (error) {
        console.error("Get registrations error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve registrations"
        });
    }
};


// =====================================================
// CANCEL AN EXAM REGISTRATION
// =====================================================

const cancelRegistration = async (req, res) => {
    try {
        const student_id = req.user.user_id;
        const { registration_id } = req.params;

        const [rows] = await db.query(
            `SELECT
                er.registration_id,
                er.status,
                (TIMESTAMP(es.exam_date, es.start_time) > NOW()) AS not_started,
                (SELECT COUNT(*) FROM attendance_records ar
                  WHERE ar.registration_id = er.registration_id) AS attended
             FROM exam_registrations er
             JOIN exam_schedules es ON es.schedule_id = er.schedule_id
             WHERE er.registration_id = ? AND er.student_id = ?`,
            [registration_id, student_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Registration not found"
            });
        }

        const registration = rows[0];

        if (registration.status !== "Registered") {
            return res.status(400).json({
                message: "This registration is already cancelled"
            });
        }

        if (!registration.not_started || Number(registration.attended) > 0) {
            return res.status(400).json({
                message: "The exam has already started. Registration cannot be cancelled"
            });
        }

        await db.query(
            "UPDATE exam_registrations SET status = 'Cancelled' WHERE registration_id = ?",
            [registration_id]
        );

        res.status(200).json({
            message: "Registration cancelled successfully"
        });

    } catch (error) {
        console.error("Cancel registration error:", error.message);

        res.status(500).json({
            message: "Failed to cancel registration"
        });
    }
};


// =====================================================
// ROLL NUMBER SLIP (the page prints it and draws the QR code from qr_token)
// =====================================================

const getRollSlip = async (req, res) => {
    try {
        const student_id = req.user.user_id;
        const { registration_id } = req.params;

        const [slips] = await db.query(
            `SELECT
                er.registration_id,
                er.roll_number,
                er.qr_token,
                u.full_name,
                u.registration_no,
                p.course_code,
                p.course_name,
                p.exam_type,
                p.total_marks,
                DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                es.start_time,
                es.end_time,
                es.room
             FROM exam_registrations er
             JOIN users u ON u.user_id = er.student_id
             JOIN exam_schedules es ON es.schedule_id = er.schedule_id
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE er.registration_id = ?
               AND er.student_id = ?
               AND er.status = 'Registered'`,
            [registration_id, student_id]
        );

        if (slips.length === 0) {
            return res.status(404).json({
                message: "Roll number slip not found"
            });
        }

        res.status(200).json({
            message: "Roll number slip retrieved successfully",
            slip: slips[0]
        });

    } catch (error) {
        console.error("Roll slip error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve roll number slip"
        });
    }
};


// Same slip as a PDF with the QR code drawn from qr_token
const getRollSlipPdf = async (req, res) => {
    try {
        const [slips] = await db.query(
            `SELECT er.roll_number, er.qr_token, u.full_name, u.registration_no, p.course_code, p.course_name,
                    p.exam_type, p.total_marks, DATE_FORMAT(es.exam_date, '%Y-%m-%d') AS exam_date,
                    es.start_time, es.end_time, es.room
             FROM exam_registrations er
             JOIN users u ON u.user_id = er.student_id
             JOIN exam_schedules es ON es.schedule_id = er.schedule_id
             JOIN faculty_exam_papers p ON p.paper_id = es.paper_id
             WHERE er.registration_id = ? AND er.student_id = ? AND er.status = 'Registered'`,
            [req.params.registration_id, req.user.user_id]);
        if (slips.length === 0) return res.status(404).json({ message: "Roll number slip not found" });
        const buf = await require("../services/pdfService").rollSlipPdf(slips[0]);
        res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="roll-slip-${slips[0].roll_number}.pdf"` });
        res.send(buf);
    } catch (error) {
        console.error("Roll slip PDF error:", error.message);
        res.status(500).json({ message: "Failed to generate roll number slip" });
    }
};


// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
    getAvailableCourses,
    enrollInCourse,
    getMyEnrollments,
    dropEnrollment,
    getMyExams,
    registerForExam,
    getMyRegistrations,
    cancelRegistration,
    getRollSlip,
    getRollSlipPdf
};
