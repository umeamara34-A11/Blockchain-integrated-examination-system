# Exam Cell and Student API (for the frontend)

Base URL: `http://localhost:5000`

Every request except login sends the token in a header: `Authorization: Bearer <token>`.
Login: `POST /api/users/login` with `{ "email": "...", "password": "..." }`. The reply has `token` and `user`.
Errors always look like `{ "message": "..." }` with a status code (400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict).
Dates are sent as `YYYY-MM-DD` and times as `HH:MM:SS`.

## Test accounts
| Role | Email | Password |
|---|---|---|
| Exam Cell | examcell@test.com | ExamCell@123 |
| Student | student@test.com | Student@123 |
| Invigilator | invigilator@test.com | Invigilator@123 |

## Exam Cell and Admin (role 4 or 1)
| What | Request | Body | Reply |
|---|---|---|---|
| Create exam schedule | `POST /api/exams/schedule` | `paper_id, exam_date, start_time, end_time, room` | `schedule_id` (paper must be Approved) |
| List exam schedules | `GET /api/exams/schedules` | | `schedules[]` |
| Create a room | `POST /api/exams/rooms` | `room_name, building, capacity` | `room_id` |
| List rooms | `GET /api/exams/rooms` | | `rooms[]` |
| Allocate a room | `PATCH /api/exams/schedules/:schedule_id/room` | `room_id` | room name. 409 if the room is busy at that time or too small |
| Assign an invigilator | `POST /api/exams/schedules/:schedule_id/invigilators` | `invigilator_id` | 409 if already assigned or has another exam at that time |
| List invigilators | `GET /api/exams/schedules/:schedule_id/invigilators` | | `invigilators[]` |
| Remove an invigilator | `DELETE /api/exams/schedules/:schedule_id/invigilators/:invigilator_id` | | message |
| Student roster | `GET /api/exams/schedules/:schedule_id/roster` | | `exam`, `registered`, `students[]` (roll number, name, status, attendance) |
| Send notifications | `POST /api/exams/schedules/:schedule_id/notify` | | `students_notified`, `invigilators_notified`. Needs a room first |
| Monitor all exams | `GET /api/exams/overview` | | `exams[]` with `registered`, `present`, `invigilators`, `progress` (Upcoming, In progress, Completed) |
| Set a student's fee flag | `PUT /api/exams/fees` | `student_id, semester_id, status` (Paid, Unpaid or Waived) | message |

Only Exam Cell (role 4) can create schedules and list schedules. The other routes accept Admin as well.

## Student (role 5)
| What | Request | Body | Reply |
|---|---|---|---|
| Courses I can join | `GET /api/students/available-courses` | | `courses[]` |
| Enroll (active semester) | `POST /api/students/enroll` | `course_id` | `enrollment_id`, `semester` |
| My enrollments | `GET /api/students/enrollments` | | `enrollments[]` |
| Drop a course | `PATCH /api/students/enrollments/:enrollment_id/drop` | | message. 409 if still registered for its exam |
| Exams for my courses | `GET /api/students/my-exams` | | `exams[]` (with `registration_id` and `roll_number` once registered) |
| Register for an exam | `POST /api/students/exam-registrations` | `schedule_id` | `registration_id`, `roll_number` |
| My registrations | `GET /api/students/exam-registrations` | | `registrations[]` |
| Cancel a registration | `PATCH /api/students/exam-registrations/:registration_id/cancel` | | message |
| Roll number slip | `GET /api/students/roll-slip/:registration_id` | | `slip` |

### Registration rules (the order they are checked)
1. The exam date must not have passed.
2. The student must be enrolled in the course.
3. The fee must be Paid or Waived for that semester.
4. The student must not already be registered.
5. The room must have a free seat.

### Roll number slip
`slip` holds `full_name, registration_no, roll_number, course_code, course_name, exam_type, total_marks, exam_date, start_time, end_time, room, qr_token`.
The page should draw a QR code from `qr_token` and let the student print the slip (the browser's Print to PDF is enough).
The invigilator module will scan this token to mark attendance.

## Notifications (any logged-in user)
`GET /api/notifications` returns `{ success, data: [ { title, message, is_read, created_at } ] }`.
