# Invigilator, Ledger and Audit API (for the frontend)

Base URL: `http://localhost:5000`. Send the login token as `Authorization: Bearer <token>`.
Errors look like `{ "message": "..." }` (400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict).

Test account: `invigilator@test.com` / `Invigilator@123` (role 6).

## Invigilator (role 6)
| What | Request | Body | Reply |
|---|---|---|---|
| My exam duties | `GET /api/invigilator/duties` | | `duties[]` (course, date, time, room, `registered`, `present`) |
| Students of an exam | `GET /api/invigilator/schedules/:schedule_id/students` | | `students[]` (roll number, name, `attendance`, `marked_at`) |
| Scan a QR code | `POST /api/invigilator/attendance/scan` | `schedule_id, qr_token` | student name, roll number, `status: "Present"` |
| Close the exam | `POST /api/invigilator/schedules/:schedule_id/close` | | `marked_absent` (only after the exam has ended) |

### Scan rules (checked in this order)
1. The invigilator must be assigned to the exam (403).
2. Attendance opens 30 minutes before the start and closes at the end time (409).
3. The QR code must belong to a registration (404) for this exam (400) that is not cancelled (400).
4. The student must not be marked already (409).

The page scans the QR code with the camera, reads the text inside it (that text is `qr_token` from the student's roll slip) and sends it to the scan route.

## Attendance report and verification (role 6 on duty, 4 Exam Cell, 1 Admin)
| What | Request | Reply |
|---|---|---|
| Attendance report | `GET /api/invigilator/schedules/:schedule_id/report` | `summary` (registered, present, absent, not_marked) and `students[]` |
| Check one record | `GET /api/invigilator/attendance/:attendance_id/verify` | `verified` and `checks` |

## Ledger (role 1 Admin, 3 HOD, 4 Exam Cell)
| What | Request | Reply |
|---|---|---|
| Latest blocks | `GET /api/ledger/blocks?limit=50` | `blocks[]` (newest first; `document_type` is Paper or Attendance) |
| Check everything | `GET /api/ledger/verify` | `verified`, `ledger`, `audit_trail`, `blocks_by_type` |

## Audit trail (role 1 Admin only)
| What | Request | Reply |
|---|---|---|
| View logs | `GET /api/audit-logs?limit=100&action=PAPER_DOWNLOADED&entity_type=Paper` | `logs[]` (filters are optional) |
| Export | `GET /api/audit-logs/export` | a CSV file (`text/csv`) |
