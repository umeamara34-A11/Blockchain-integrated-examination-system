# Blockchain Integrated Examination & Paper Vetting System

Final-year project (NUML). A role-based web system that covers the whole examination life cycle: faculty author papers mapped to Course Learning Outcomes (CLOs), the HOD vets and approves them, the Exam Cell schedules exams and allocates rooms and invigilators, invigilators mark QR-based attendance, and every important action is recorded in a tamper-evident, hash-chained ledger that can be verified publicly.

## Architecture

```mermaid
flowchart LR
  B[Browser: React 19 + Vite] -->|HTTPS JSON, JWT| A[Express 5 API :5001]
  A --> M[(MySQL 8)]
  A --> F[uploads/: AES-256-GCM encrypted PDFs]
  A --> L[Ledger tables: blockchain_transactions, chain_receipts, audit_logs]
  A --> N[anchors/ledger_anchor.json]
  A -.optional.-> C[EVM chain: Ganache / PaperRegistry contract]
  A -.optional.-> S[SMTP server: email notifications]
```

## Roles and permissions

| Role (id) | Can do |
|---|---|
| Admin (1) | Manage users, departments, curriculum, audit logs, view ledger |
| Faculty (2) | Submit papers (PDF + CLO-mapped questions), view own papers, invigilate, see assignments |
| HOD (3) | Review (approve/reject with password confirmation), assign courses to faculty, view ledger |
| Exam Cell (4) | Schedule exams, rooms, invigilators, notifications, fees, results entry/publish |
| Student (5) | Enroll in courses, register for exams, roll slips, view results |
| Invigilator (6) | View duties, scan attendance QR codes, close sessions and file reports |

Public (no login): result/paper verification portal (`POST /api/public/verify`), `GET /api/health`.

## Paper workflow

`Draft -> Pending -> Approved -> Scheduled -> Conducted -> Published`

Papers are validated against course CLOs at submission, reviewed by the HOD, released for download only shortly before the exam (`PAPER_RELEASE_HOURS`), and results are published after the exam is conducted.

## Security model

- Passwords: bcrypt; failed-login lockout; login rate limit (10 failed attempts / 15 min / IP).
- Sessions: JWT with a per-user `token_version` (logout / password change invalidates old tokens).
- Papers: SHA-256 fingerprint, AES-256-GCM encrypted at rest; the AES key is wrapped with the owner's RSA public key; reviewer decisions are RSA-signed.
- Ledger: append-only `blockchain_transactions` hash chain; MySQL triggers block UPDATE/DELETE on ledger, receipts, audit logs and signing keys.
- Anchor file (`backend/anchors/ledger_anchor.json`, HMAC-protected) detects wholesale ledger truncation or rewrite.
- HTTP: helmet headers, CORS allow-list (mandatory in production), global rate limit (300/min), sign-up and public verify limits, 100 kb JSON body limit, 10 MB PDF-only uploads, no stack traces in responses.
- Optional mirror of fingerprints to an EVM chain (`CHAIN_ENABLED=true`).

## Setup

Prerequisites: Node.js 22+ (developed on 24), MySQL 8 running locally.

```bash
# 1. Backend
cd backend
cp .env.example .env            # edit DB_* and generate JWT_SECRET / KEY_SECRET
npm install
npm run db:setup -- --demo      # create DB, import schema, migrate, seed demo data (idempotent)
npm start                       # http://localhost:5001

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env            # VITE_API_URL=http://localhost:5001
npm install
npm run dev                     # http://localhost:5173
```

Demo accounts (password `Demo@1234`, created only with `--demo`; never use in production):
`admin@numl.edu.pk`, `examcell@numl.edu.pk`, `hod@numl.edu.pk`, `faculty@numl.edu.pk`, `invigilator@numl.edu.pk`, `student@numl.edu.pk`, `student2@numl.edu.pk`.

Docker (untested in the authoring environment): copy `backend/.env.example` to `.env` at the repo root, set `DB_PASSWORD`, `JWT_SECRET`, `KEY_SECRET`, `CORS_ORIGIN=http://localhost:8080`, then `docker compose up --build`. Frontend on :8080, API on :5001.

## Environment variables (backend)

| Variable | Default | Purpose |
|---|---|---|
| PORT | 5000 | API port (set 5001 on macOS, AirPlay uses 5000) |
| NODE_ENV | - | `production` enforces CORS_ORIGIN, strong JWT_SECRET, quieter errors |
| TRUST_PROXY | off | Number of proxies in front of the API (for correct client IPs) |
| DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME | - | MySQL connection (DB_USER, DB_NAME required) |
| JWT_SECRET | required | JWT signing secret, 32+ chars |
| JWT_EXPIRES_IN | 8h | Token lifetime |
| KEY_SECRET | required | 16+ chars; protects stored private keys and anchor HMAC |
| CORS_ORIGIN | empty | Comma-separated allowed origins (required in production) |
| SIGNUP_MODE | approval | `approval`, `open` or `off` |
| PAPER_RELEASE_HOURS | 2 | Hours before exam when a paper can be downloaded |
| ANCHOR_FILE | anchors/ledger_anchor.json | Anchor file location |
| CHAIN_ENABLED | false | Mirror to EVM chain |
| CHAIN_RPC_URL / CHAIN_PRIVATE_KEY / CHAIN_INFO_FILE | - | EVM node, signer key, contract info file |
| SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM | empty | Email; with no SMTP_HOST emails are only logged |
| MYSQLDUMP_PATH | auto | mysqldump location for `scripts/backupDb.js` |
| PATCH_ROOT | backend dir | Used by legacy patch scripts only |

Frontend: `VITE_API_URL` (build-time API base URL).

## API overview

All routes are under `/api` and need `Authorization: Bearer <token>` unless noted. Role ids in brackets.

| Module | Base path | Notes |
|---|---|---|
| Health | `GET /api/health`, `/api/ready` | public; 503 when DB is down |
| Users / auth | `/api/users` | `POST /login`, `/register`, `/logout`, `/change-password`, profile |
| Admin | `/api/admin` [1] | users CRUD/status/password, roles, departments |
| Papers | `/api/papers` | `POST /submit` [2], `/my-papers` [2], `/pending` [3], `/approved`, `PATCH /review/:id` [3], `/history` [3], `/:id/detail` |
| Paper validation and security | `/api` | `/papers/:id/report`, `/papers/:id/verify`, `/papers/:id/download`, `/curriculum/*`, `/notifications`, `POST /public/verify` (public) |
| Exams | `/api/exams` | schedules (create, list, update) |
| Exam Cell | `/api/exams` [1,4] | rooms, room allocation, invigilators, roster, `POST /schedules/:id/notify`, overview, fees |
| Lookups | `/api/lookup` | semesters, invigilators, students, faculty |
| Assignments | `/api/assignments` | course-to-faculty assignments [1,3], `/mine` [2] |
| Students | `/api/students` [5] | exam schedules, courses, enrollments, exam registrations, roll slips |
| Invigilator | `/api/invigilator` [2,6] | duties, student list, attendance scan, close session, report |
| Ledger and audit | `/api` | `/ledger/blocks`, `/ledger/verify` [1,3,4], `/audit-logs` (+export, summary) [1] |
| Results | `/api/results` | result entry, publication and student results |
| Curriculum admin | `/api/curriculum-admin` | programs, courses, CLOs, PLOs, CLO-PLO mapping |

See `backend/routes/*.js` for the authoritative list.

## Testing

```bash
cd backend && npm test        # node --test: unit tests + API integration tests
cd frontend && npm test       # vitest
cd frontend && npm run build
```

Integration tests start the real app and skip themselves if MySQL is unreachable; the role-guard test also needs the demo accounts (`db:setup -- --demo`).

## Operations

- Health: `GET /api/health` returns status, DB state, version, uptime, ledger mode.
- Request log: one line per request (`METHOD path status ms user=id`), health checks excluded.
- Email: set `SMTP_*` to enable schedule and paper-decision emails; failures never affect the API response.
- Backups: `node backend/scripts/backupDb.js` writes to `backend/backups/`.

## Troubleshooting

- `EADDRINUSE :5000`: macOS AirPlay Receiver uses 5000; the default here is 5001.
- `Your .env file is missing ...`: copy `backend/.env.example` and fill it in.
- `CORS_ORIGIN must be set in production`: set your frontend URL(s) in `CORS_ORIGIN`.
- Login says too many attempts: wait 15 minutes or restart the API (limits are in memory).
- "Ledger is NOT intact" after switching databases: the anchor file belongs to one database; reset with `node scripts/resetAnchor.js` only if you know why.
- `npm run db:setup` is safe to re-run; it only imports the base schema into an empty database.

## Project structure

```
backend/  server.js  config/  controllers/  routes/  middleware/  services/  utils/
          migrations/ (run by scripts/migrate.js)  scripts/ (db setup, seeds, backups)  test/
frontend/ src/{api,auth,layout,pages,ui}   Dockerfile  nginx.conf
Database/ blockchain_exam_system_full.sql   (base schema + reference data)
docker-compose.yml   .github/workflows/ci.yml
```
