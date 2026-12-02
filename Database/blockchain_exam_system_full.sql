-- =====================================================================
-- Blockchain Integrated Examination and Paper Vetting System
-- ONE complete, clean database script (MySQL 8)
-- Covers modules M1-M9 of the project proposal.
-- Run on an empty database. Tables are in foreign-key order.
-- =====================================================================

USE blockchain_exam_system;
SET NAMES utf8mb4;

-- =====================================================================
-- M1  USERS, ROLES, AUTHENTICATION
-- =====================================================================

CREATE TABLE roles (
    role_id INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE departments (
    department_id INT AUTO_INCREMENT PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE programs (
    program_id INT AUTO_INCREMENT PRIMARY KEY,
    department_id INT NOT NULL,
    program_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_program_department
        FOREIGN KEY (department_id) REFERENCES departments(department_id)
        ON DELETE CASCADE,
    CONSTRAINT unique_department_program UNIQUE (department_id, program_name)
) ENGINE=InnoDB;

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    department_id INT NULL,
    program_id INT NULL,
    registration_no VARCHAR(30) NULL UNIQUE,          -- students: e.g. RCF-50075
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,                   -- hashed (bcrypt), never plain text
    phone VARCHAR(20) NULL,
    two_fa_enabled TINYINT(1) NOT NULL DEFAULT 0,     -- optional 2FA
    two_fa_secret VARCHAR(255) NULL,
    status ENUM('Active','Inactive') DEFAULT 'Active',
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id) REFERENCES roles(role_id),
    CONSTRAINT fk_users_department
        FOREIGN KEY (department_id) REFERENCES departments(department_id)
        ON DELETE SET NULL,
    CONSTRAINT fk_users_program
        FOREIGN KEY (program_id) REFERENCES programs(program_id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

-- RSA key pairs for digital signatures (faculty, HOD, exam cell)
CREATE TABLE user_keys (
    key_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    public_key TEXT NOT NULL,
    private_key_encrypted TEXT NULL,                  -- store encrypted, or leave NULL if kept client-side
    key_fingerprint CHAR(64) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP NULL,
    CONSTRAINT fk_key_user
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- M7  BLOCKCHAIN RECORDS (referenced by papers, attendance, results...)
-- =====================================================================

CREATE TABLE blockchain_transactions (
    tx_id INT AUTO_INCREMENT PRIMARY KEY,
    tx_hash VARCHAR(100) NULL UNIQUE,                 -- transaction id returned by the chain
    document_type ENUM('Paper','Attendance','Result','Marksheet','Certificate') NOT NULL,
    reference_id INT NULL,                            -- id of the row in its own table
    document_hash CHAR(64) NOT NULL,                  -- SHA-256 stored on-chain
    block_number BIGINT NULL,
    network VARCHAR(50) NULL,                         -- e.g. Ganache, Sepolia
    contract_address VARCHAR(100) NULL,
    status ENUM('Pending','Confirmed','Failed') NOT NULL DEFAULT 'Pending',
    submitted_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP NULL,
    INDEX idx_bc_hash (document_hash),
    INDEX idx_bc_ref (document_type, reference_id),
    CONSTRAINT fk_bc_user
        FOREIGN KEY (submitted_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================================
-- ACADEMIC STRUCTURE
-- =====================================================================

CREATE TABLE semesters (
    semester_id INT AUTO_INCREMENT PRIMARY KEY,
    semester_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('Upcoming','Active','Completed') DEFAULT 'Upcoming',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE courses (
    course_id INT AUTO_INCREMENT PRIMARY KEY,
    program_id INT NOT NULL,
    course_code VARCHAR(20) NOT NULL UNIQUE,
    course_name VARCHAR(150) NOT NULL,
    credit_hours INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_course_program
        FOREIGN KEY (program_id) REFERENCES programs(program_id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- Which faculty teach / set papers for which course in which semester
CREATE TABLE course_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    faculty_id INT NOT NULL,
    semester_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ca_course   FOREIGN KEY (course_id)   REFERENCES courses(course_id)     ON DELETE CASCADE,
    CONSTRAINT fk_ca_faculty  FOREIGN KEY (faculty_id)  REFERENCES users(user_id)         ON DELETE CASCADE,
    CONSTRAINT fk_ca_semester FOREIGN KEY (semester_id) REFERENCES semesters(semester_id) ON DELETE CASCADE,
    CONSTRAINT unique_course_faculty_semester UNIQUE (course_id, faculty_id, semester_id)
) ENGINE=InnoDB;

-- =====================================================================
-- CLO / PLO (Goal 3)
-- =====================================================================

CREATE TABLE plos (
    plo_id INT AUTO_INCREMENT PRIMARY KEY,
    program_id INT NOT NULL,
    plo_code VARCHAR(20) NOT NULL,
    plo_description VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_plo_program
        FOREIGN KEY (program_id) REFERENCES programs(program_id) ON DELETE CASCADE,
    CONSTRAINT unique_program_plo UNIQUE (program_id, plo_code)
) ENGINE=InnoDB;

CREATE TABLE clos (
    clo_id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    clo_code VARCHAR(20) NOT NULL,
    clo_description VARCHAR(500) NOT NULL,
    taxonomy_level VARCHAR(20) NULL,                  -- Bloom's level
    taxonomy_keywords VARCHAR(500) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_clo_course
        FOREIGN KEY (course_id) REFERENCES courses(course_id) ON DELETE CASCADE,
    CONSTRAINT unique_course_clo UNIQUE (course_id, clo_code)
) ENGINE=InnoDB;

CREATE TABLE clo_plo_mapping (
    mapping_id INT AUTO_INCREMENT PRIMARY KEY,
    clo_id INT NOT NULL,
    plo_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mapping_clo FOREIGN KEY (clo_id) REFERENCES clos(clo_id) ON DELETE CASCADE,
    CONSTRAINT fk_mapping_plo FOREIGN KEY (plo_id) REFERENCES plos(plo_id) ON DELETE CASCADE,
    CONSTRAINT unique_clo_plo UNIQUE (clo_id, plo_id)
) ENGINE=InnoDB;

-- =====================================================================
-- M3 / M4  PAPER SUBMISSION AND HOD VETTING
-- =====================================================================

CREATE TABLE faculty_exam_papers (
    paper_id INT AUTO_INCREMENT PRIMARY KEY,
    faculty_id INT NOT NULL,
    course_id INT NULL,
    semester_id INT NULL,
    course_code VARCHAR(20) NOT NULL,
    course_name VARCHAR(150) NOT NULL,
    exam_type VARCHAR(50) NOT NULL,                   -- Midterm, Final, Quiz ...
    total_marks INT NOT NULL,
    file_path VARCHAR(255),                           -- uploaded / encrypted file
    mongo_doc_id VARCHAR(50) NULL,                    -- paper JSON stored in MongoDB
    paper_hash CHAR(64) NULL,                         -- SHA-256 of final paper
    faculty_signature TEXT NULL,                      -- RSA signature
    hod_signature TEXT NULL,
    hod_id INT NULL,
    encryption_iv VARCHAR(64) NULL,                   -- AES details
    blockchain_tx_id INT NULL,
    -- workflow: Draft -> Pending(submitted) -> Approved/Rejected -> Scheduled -> Conducted -> Published
    status ENUM('Draft','Pending','Approved','Rejected','Scheduled','Conducted','Published')
        DEFAULT 'Pending',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP NULL,
    CONSTRAINT fk_faculty_exam_paper
        FOREIGN KEY (faculty_id) REFERENCES users(user_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_paper_course
        FOREIGN KEY (course_id) REFERENCES courses(course_id),
    CONSTRAINT fk_paper_semester
        FOREIGN KEY (semester_id) REFERENCES semesters(semester_id),
    CONSTRAINT fk_paper_hod
        FOREIGN KEY (hod_id) REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT fk_paper_blockchain
        FOREIGN KEY (blockchain_tx_id) REFERENCES blockchain_transactions(tx_id) ON DELETE SET NULL,
    INDEX idx_paper_status (status)
) ENGINE=InnoDB;

-- Each question of a paper, mapped to CLOs (Objective 3.2)
CREATE TABLE paper_questions (
    question_id INT AUTO_INCREMENT PRIMARY KEY,
    paper_id INT NOT NULL,
    question_no INT NOT NULL,
    question_text TEXT NOT NULL,
    marks INT NOT NULL,
    taxonomy_level VARCHAR(20) NULL,
    CONSTRAINT fk_pq_paper
        FOREIGN KEY (paper_id) REFERENCES faculty_exam_papers(paper_id) ON DELETE CASCADE,
    CONSTRAINT unique_paper_question UNIQUE (paper_id, question_no)
) ENGINE=InnoDB;

CREATE TABLE paper_question_clos (
    question_clo_id INT AUTO_INCREMENT PRIMARY KEY,
    question_id INT NOT NULL,
    clo_id INT NOT NULL,
    CONSTRAINT fk_pqc_question FOREIGN KEY (question_id) REFERENCES paper_questions(question_id) ON DELETE CASCADE,
    CONSTRAINT fk_pqc_clo      FOREIGN KEY (clo_id)      REFERENCES clos(clo_id)                 ON DELETE CASCADE,
    CONSTRAINT unique_question_clo UNIQUE (question_id, clo_id)
) ENGINE=InnoDB;

CREATE TABLE paper_review_history (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    paper_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    decision ENUM('Approved','Rejected') NOT NULL,
    review_comment TEXT,
    signature TEXT NULL,
    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_review_paper
        FOREIGN KEY (paper_id) REFERENCES faculty_exam_papers(paper_id) ON DELETE CASCADE,
    CONSTRAINT fk_review_user
        FOREIGN KEY (reviewer_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- M6  EXAM CELL / ADMIN: ROOMS, SCHEDULES, INVIGILATORS
-- =====================================================================

CREATE TABLE rooms (
    room_id INT AUTO_INCREMENT PRIMARY KEY,
    room_name VARCHAR(100) NOT NULL UNIQUE,
    building VARCHAR(100) NULL,
    capacity INT NOT NULL,
    status ENUM('Available','Unavailable') DEFAULT 'Available'
) ENGINE=InnoDB;

CREATE TABLE exam_schedules (
    schedule_id INT AUTO_INCREMENT PRIMARY KEY,
    paper_id INT NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room VARCHAR(100) NOT NULL,                       -- room name (used by current backend)
    room_id INT NULL,                                 -- optional link to rooms table
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_schedule_paper
        FOREIGN KEY (paper_id) REFERENCES faculty_exam_papers(paper_id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_user
        FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_room
        FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE invigilator_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    schedule_id INT NOT NULL,
    invigilator_id INT NOT NULL,
    assigned_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ia_schedule    FOREIGN KEY (schedule_id)    REFERENCES exam_schedules(schedule_id) ON DELETE CASCADE,
    CONSTRAINT fk_ia_invigilator FOREIGN KEY (invigilator_id) REFERENCES users(user_id)              ON DELETE CASCADE,
    CONSTRAINT fk_ia_assigned_by FOREIGN KEY (assigned_by)    REFERENCES users(user_id)              ON DELETE SET NULL,
    CONSTRAINT unique_schedule_invigilator UNIQUE (schedule_id, invigilator_id)
) ENGINE=InnoDB;

-- =====================================================================
-- M2  STUDENT: ENROLLMENT, FEES (simulated), EXAM REGISTRATION, ROLL SLIPS
-- =====================================================================

CREATE TABLE enrollments (
    enrollment_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    semester_id INT NOT NULL,
    status ENUM('Enrolled','Dropped','Completed') DEFAULT 'Enrolled',
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_enr_student  FOREIGN KEY (student_id)  REFERENCES users(user_id)         ON DELETE CASCADE,
    CONSTRAINT fk_enr_course   FOREIGN KEY (course_id)   REFERENCES courses(course_id)     ON DELETE CASCADE,
    CONSTRAINT fk_enr_semester FOREIGN KEY (semester_id) REFERENCES semesters(semester_id) ON DELETE CASCADE,
    CONSTRAINT unique_enrollment UNIQUE (student_id, course_id, semester_id)
) ENGINE=InnoDB;

-- Fee status is a simulated flag (payment gateway is out of scope)
CREATE TABLE student_fee_status (
    fee_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    semester_id INT NOT NULL,
    status ENUM('Paid','Unpaid','Waived') NOT NULL DEFAULT 'Unpaid',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_fee_student  FOREIGN KEY (student_id)  REFERENCES users(user_id)         ON DELETE CASCADE,
    CONSTRAINT fk_fee_semester FOREIGN KEY (semester_id) REFERENCES semesters(semester_id) ON DELETE CASCADE,
    CONSTRAINT unique_student_semester_fee UNIQUE (student_id, semester_id)
) ENGINE=InnoDB;

-- Exam registration + roll number slip (slip carries the QR used by invigilators)
CREATE TABLE exam_registrations (
    registration_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    schedule_id INT NOT NULL,
    roll_number VARCHAR(30) NOT NULL UNIQUE,
    qr_token VARCHAR(255) NOT NULL UNIQUE,
    slip_path VARCHAR(255) NULL,
    status ENUM('Registered','Cancelled') DEFAULT 'Registered',
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reg_student  FOREIGN KEY (student_id)  REFERENCES users(user_id)              ON DELETE CASCADE,
    CONSTRAINT fk_reg_schedule FOREIGN KEY (schedule_id) REFERENCES exam_schedules(schedule_id) ON DELETE CASCADE,
    CONSTRAINT unique_student_schedule UNIQUE (student_id, schedule_id)
) ENGINE=InnoDB;

-- =====================================================================
-- M5  INVIGILATOR: QR ATTENDANCE
-- =====================================================================

CREATE TABLE attendance_records (
    attendance_id INT AUTO_INCREMENT PRIMARY KEY,
    registration_id INT NOT NULL,
    schedule_id INT NOT NULL,
    invigilator_id INT NOT NULL,
    status ENUM('Present','Absent') NOT NULL DEFAULT 'Present',
    marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    attendance_hash CHAR(64) NULL,
    blockchain_tx_id INT NULL,
    CONSTRAINT fk_att_registration FOREIGN KEY (registration_id) REFERENCES exam_registrations(registration_id) ON DELETE CASCADE,
    CONSTRAINT fk_att_schedule     FOREIGN KEY (schedule_id)     REFERENCES exam_schedules(schedule_id)         ON DELETE CASCADE,
    CONSTRAINT fk_att_invigilator  FOREIGN KEY (invigilator_id)  REFERENCES users(user_id)                      ON DELETE CASCADE,
    CONSTRAINT fk_att_blockchain   FOREIGN KEY (blockchain_tx_id) REFERENCES blockchain_transactions(tx_id)     ON DELETE SET NULL,
    CONSTRAINT unique_attendance UNIQUE (registration_id)
) ENGINE=InnoDB;

-- =====================================================================
-- M8  RESULTS, GPA / CGPA, MARKSHEETS, CERTIFICATES
-- =====================================================================

CREATE TABLE grading_scheme (
    grade_id INT AUTO_INCREMENT PRIMARY KEY,
    grade_letter VARCHAR(3) NOT NULL UNIQUE,
    min_percentage DECIMAL(5,2) NOT NULL,
    max_percentage DECIMAL(5,2) NOT NULL,
    grade_points DECIMAL(3,2) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE student_results (
    result_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    semester_id INT NOT NULL,
    marks_obtained DECIMAL(6,2) NOT NULL,
    total_marks DECIMAL(6,2) NOT NULL,
    grade VARCHAR(3) NULL,
    grade_points DECIMAL(3,2) NULL,
    status ENUM('Draft','Submitted','Approved','Published') NOT NULL DEFAULT 'Draft',
    entered_by INT NULL,
    approved_by INT NULL,
    approval_signature TEXT NULL,
    result_hash CHAR(64) NULL,
    blockchain_tx_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_res_student    FOREIGN KEY (student_id)       REFERENCES users(user_id)                  ON DELETE CASCADE,
    CONSTRAINT fk_res_course     FOREIGN KEY (course_id)        REFERENCES courses(course_id)              ON DELETE CASCADE,
    CONSTRAINT fk_res_semester   FOREIGN KEY (semester_id)      REFERENCES semesters(semester_id)          ON DELETE CASCADE,
    CONSTRAINT fk_res_entered    FOREIGN KEY (entered_by)       REFERENCES users(user_id)                  ON DELETE SET NULL,
    CONSTRAINT fk_res_approved   FOREIGN KEY (approved_by)      REFERENCES users(user_id)                  ON DELETE SET NULL,
    CONSTRAINT fk_res_blockchain FOREIGN KEY (blockchain_tx_id) REFERENCES blockchain_transactions(tx_id)  ON DELETE SET NULL,
    CONSTRAINT unique_student_course_semester UNIQUE (student_id, course_id, semester_id)
) ENGINE=InnoDB;

CREATE TABLE student_gpa (
    gpa_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    semester_id INT NOT NULL,
    semester_credit_hours INT NOT NULL DEFAULT 0,
    gpa DECIMAL(4,2) NOT NULL,
    cgpa DECIMAL(4,2) NOT NULL,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_gpa_student  FOREIGN KEY (student_id)  REFERENCES users(user_id)         ON DELETE CASCADE,
    CONSTRAINT fk_gpa_semester FOREIGN KEY (semester_id) REFERENCES semesters(semester_id) ON DELETE CASCADE,
    CONSTRAINT unique_student_semester_gpa UNIQUE (student_id, semester_id)
) ENGINE=InnoDB;

CREATE TABLE marksheets (
    marksheet_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    semester_id INT NOT NULL,
    verification_code VARCHAR(64) NOT NULL UNIQUE,    -- encoded in the QR code
    file_path VARCHAR(255) NULL,
    document_hash CHAR(64) NULL,
    blockchain_tx_id INT NULL,
    issued_by INT NULL,
    issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ms_student    FOREIGN KEY (student_id)       REFERENCES users(user_id)                 ON DELETE CASCADE,
    CONSTRAINT fk_ms_semester   FOREIGN KEY (semester_id)      REFERENCES semesters(semester_id)         ON DELETE CASCADE,
    CONSTRAINT fk_ms_blockchain FOREIGN KEY (blockchain_tx_id) REFERENCES blockchain_transactions(tx_id) ON DELETE SET NULL,
    CONSTRAINT fk_ms_issuer     FOREIGN KEY (issued_by)        REFERENCES users(user_id)                 ON DELETE SET NULL,
    CONSTRAINT unique_student_semester_marksheet UNIQUE (student_id, semester_id)
) ENGINE=InnoDB;

CREATE TABLE certificates (
    certificate_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    program_id INT NOT NULL,
    certificate_no VARCHAR(50) NOT NULL UNIQUE,       -- public Certificate ID
    verification_code VARCHAR(64) NOT NULL UNIQUE,
    file_path VARCHAR(255) NULL,
    document_hash CHAR(64) NULL,
    blockchain_tx_id INT NULL,
    status ENUM('Valid','Revoked') DEFAULT 'Valid',
    issue_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cert_student    FOREIGN KEY (student_id)       REFERENCES users(user_id)                 ON DELETE CASCADE,
    CONSTRAINT fk_cert_program    FOREIGN KEY (program_id)       REFERENCES programs(program_id)           ON DELETE CASCADE,
    CONSTRAINT fk_cert_blockchain FOREIGN KEY (blockchain_tx_id) REFERENCES blockchain_transactions(tx_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================================
-- M9  PUBLIC VERIFICATION PORTAL LOG
-- =====================================================================

CREATE TABLE verification_logs (
    verification_id INT AUTO_INCREMENT PRIMARY KEY,
    document_type ENUM('Paper','Marksheet','Certificate','Unknown') NOT NULL DEFAULT 'Unknown',
    reference_code VARCHAR(64) NULL,                  -- certificate ID / QR code entered
    uploaded_document_hash CHAR(64) NULL,
    result ENUM('Authentic','Tampered','Not Found') NOT NULL,
    requester_ip VARCHAR(45) NULL,
    verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- AUDIT TRAIL (Goal 2) AND NOTIFICATIONS
-- =====================================================================

-- Append-only: triggers below block UPDATE and DELETE.
-- user_id has no foreign key on purpose, so history survives user changes.
CREATE TABLE audit_logs (
    log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    user_email VARCHAR(100) NULL,
    action VARCHAR(50) NOT NULL,                      -- LOGIN, UPLOAD, APPROVE, VIEW ...
    entity_type VARCHAR(50) NULL,
    entity_id INT NULL,
    details TEXT NULL,
    ip_address VARCHAR(45) NULL,
    previous_log_hash CHAR(64) NULL,                  -- optional hash chain
    log_hash CHAR(64) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_entity (entity_type, entity_id),
    INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

DELIMITER $$
CREATE TRIGGER trg_audit_logs_no_update BEFORE UPDATE ON audit_logs
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is immutable: updates are not allowed';
END$$
CREATE TRIGGER trg_audit_logs_no_delete BEFORE DELETE ON audit_logs
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is immutable: deletes are not allowed';
END$$
DELIMITER ;

CREATE TABLE notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    channel ENUM('InApp','Email','SMS') NOT NULL DEFAULT 'InApp',
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- VIEWS (reports)
-- =====================================================================

-- CLO / PLO alignment report per paper (Objective 3.3)
CREATE VIEW v_paper_clo_plo_alignment AS
SELECT p.paper_id, p.course_code, q.question_no, q.marks,
       c.clo_code, pl.plo_code
FROM faculty_exam_papers p
JOIN paper_questions q            ON q.paper_id = p.paper_id
LEFT JOIN paper_question_clos qc  ON qc.question_id = q.question_id
LEFT JOIN clos c                  ON c.clo_id = qc.clo_id
LEFT JOIN clo_plo_mapping m       ON m.clo_id = c.clo_id
LEFT JOIN plos pl                 ON pl.plo_id = m.plo_id;

-- Questions that still have no CLO (must be empty before submission)
CREATE VIEW v_questions_without_clo AS
SELECT q.paper_id, q.question_id, q.question_no
FROM paper_questions q
LEFT JOIN paper_question_clos qc ON qc.question_id = q.question_id
WHERE qc.question_id IS NULL;

-- Student transcript
CREATE VIEW v_student_transcript AS
SELECT r.student_id, u.full_name, s.semester_name, c.course_code, c.course_name,
       c.credit_hours, r.marks_obtained, r.total_marks, r.grade, r.grade_points
FROM student_results r
JOIN users u      ON u.user_id = r.student_id
JOIN courses c    ON c.course_id = r.course_id
JOIN semesters s  ON s.semester_id = r.semester_id
WHERE r.status = 'Published';

-- =====================================================================
-- SEED DATA
-- =====================================================================

INSERT INTO roles (role_name, description) VALUES
('Admin',      'Manages users and system settings'),
('Faculty',    'Creates and submits examination papers'),
('HOD',        'Reviews and approves examination papers'),
('Exam Cell',  'Manages exam schedules and arrangements'),
('Student',    'Views examination schedules and results'),
('Invigilator','Marks exam attendance using QR codes');

INSERT INTO departments (department_name) VALUES
('Information Technology'),
('Computer Science'),
('Software Engineering');

INSERT INTO programs (department_id, program_name) VALUES
(1, 'Bachelor of Information Technology'),
(2, 'Bachelor of Computer Science'),
(3, 'Bachelor of Software Engineering');

INSERT INTO courses (program_id, course_code, course_name, credit_hours) VALUES
(1,'ITC101','Introduction to Information Technology',3),
(1,'ITC201','Database Systems',3),
(1,'ITC301','Web Engineering',3),
(1,'ITC401','Information Security',3),
(1,'ITC499','Final Year Project',3);

INSERT INTO semesters (semester_name, start_date, end_date, status) VALUES
('Spring 2026','2026-02-01','2026-06-30','Completed'),
('Fall 2026',  '2026-09-01','2027-01-31','Active');

INSERT INTO plos (program_id, plo_code, plo_description) VALUES
(1,'PLO1','Apply knowledge of computing and information technology to solve technical problems'),
(1,'PLO2','Analyze and design solutions to information technology problems'),
(1,'PLO3','Communicate technical solutions effectively using appropriate tools');

INSERT INTO clos (course_id, clo_code, clo_description) VALUES
(3,'CLO1','Explain fundamental concepts and technologies used in web engineering'),
(3,'CLO2','Design and develop functional web applications using appropriate technologies'),
(3,'CLO3','Apply web engineering techniques to develop and evaluate web-based solutions');

-- Sample CLO->PLO mapping for Web Engineering (adjust to your department's matrix)
INSERT INTO clo_plo_mapping (clo_id, plo_id) VALUES
(1,1),(2,2),(3,3);

INSERT INTO grading_scheme (grade_letter, min_percentage, max_percentage, grade_points) VALUES
('A+', 90.00,100.00,4.00),
('A',  85.00, 89.99,4.00),
('A-', 80.00, 84.99,3.67),
('B+', 75.00, 79.99,3.33),
('B',  70.00, 74.99,3.00),
('B-', 65.00, 69.99,2.67),
('C+', 60.00, 64.99,2.33),
('C',  55.00, 59.99,2.00),
('D',  50.00, 54.99,1.00),
('F',   0.00, 49.99,0.00);

INSERT INTO rooms (room_name, building, capacity) VALUES
('Room 101','Main Block',60),
('Room 102','Main Block',60),
('Lab 1','IT Block',40);
