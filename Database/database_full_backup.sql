INSERT INTO roles (role_name, description)
VALUES
('Admin', 'Manages users and system settings'),
('Faculty', 'Creates and submits examination papers'),
('HOD', 'Reviews and approves examination papers'),
('Exam Cell', 'Manages exam schedules and arrangements'),
('Student', 'Views examination schedules and results');
USE blockchain_exam_system;

SHOW TABLES;
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    department_id INT NULL,
    program_id INT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    status ENUM('Active','Inactive') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id)
        REFERENCES roles(role_id)
);
SHOW TABLES;
CREATE TABLE departments (
    department_id INT AUTO_INCREMENT PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO departments (department_name)
VALUES
('Information Technology'),
('Computer Science'),
('Software Engineering');
SELECT * FROM departments;

SELECT * FROM programs;
CREATE TABLE courses (
    course_id INT AUTO_INCREMENT PRIMARY KEY,
    program_id INT NOT NULL,
    course_code VARCHAR(20) NOT NULL UNIQUE,
    course_name VARCHAR(150) NOT NULL,
    credit_hours INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_course_program
    FOREIGN KEY (program_id)
    REFERENCES programs(program_id)
    ON DELETE CASCADE
);

INSERT INTO courses
(program_id, course_code, course_name, credit_hours)
VALUES
(1,'ITC101','Introduction to Information Technology',3),
(1,'ITC201','Database Systems',3),
(1,'ITC301','Web Engineering',3),
(1,'ITC401','Information Security',3),
(1,'ITC499','Final Year Project',3);
CREATE TABLE semesters (
    semester_id INT AUTO_INCREMENT PRIMARY KEY,
    semester_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('Upcoming','Active','Completed') DEFAULT 'Upcoming',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO semesters
(semester_name,start_date,end_date,status)
VALUES
('Spring 2026','2026-02-01','2026-06-30','Completed'),
('Fall 2026','2026-09-01','2027-01-31','Upcoming');

DESCRIBE faculty_exam_papers;
SHOW TABLES;
CREATE TABLE paper_review_history (
    review_id INT AUTO_INCREMENT PRIMARY KEY,

    paper_id INT NOT NULL,

    reviewer_id INT NOT NULL,

    decision ENUM('Approved','Rejected') NOT NULL,

    review_comment TEXT,

    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_review_paper
        FOREIGN KEY (paper_id)
        REFERENCES faculty_exam_papers(paper_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_review_user
        FOREIGN KEY (reviewer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);
CREATE TABLE paper_review_history (
    review_id INT AUTO_INCREMENT PRIMARY KEY,

    paper_id INT NOT NULL,

    reviewer_id INT NOT NULL,

    decision ENUM('Approved','Rejected') NOT NULL,

    review_comment TEXT,

    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_review_paper
        FOREIGN KEY (paper_id)
        REFERENCES faculty_exam_papers(paper_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_review_user
        FOREIGN KEY (reviewer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);
USE blockchain_exam_system;

SHOW TABLES;
SELECT COUNT(*) AS TotalUsers FROM users;

SELECT COUNT(*) AS TotalPapers FROM faculty_exam_papers;

SELECT COUNT(*) AS TotalSchedules FROM exam_schedules;
CREATE TABLE exam_schedules (
    schedule_id INT AUTO_INCREMENT PRIMARY KEY,

    paper_id INT NOT NULL,

    exam_date DATE NOT NULL,

    start_time TIME NOT NULL,

    end_time TIME NOT NULL,

    room VARCHAR(100) NOT NULL,

    created_by INT NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_schedule_paper
        FOREIGN KEY (paper_id)
        REFERENCES faculty_exam_papers(paper_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_schedule_user
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);
USE blockchain_exam_system;

DESCRIBE users;
SELECT * FROM roles;
SELECT
user_id,
role_id,
full_name,
email
FROM users ;    
USE blockchain_exam_system;
DESCRIBE faculty_exam_papers;
USE blockchain_exam_system;
SELECT
    paper_id,
    faculty_id,
    course_id,
    semester_id,
    course_code,
    course_name,
    exam_type,
    total_marks,
    status
FROM faculty_exam_papers
ORDER BY paper_id DESC;
SELECT
    paper_id,
    course_code,
    course_name,
    status
FROM faculty_exam_papers
ORDER BY paper_id DESC;
SELECT
    review_id,
    paper_id,
    reviewer_id,
    decision,
    review_comment,
    reviewed_at
FROM paper_review_history
ORDER BY review_id DESC;
USE blockchain_exam_system;
DESCRIBE exam_schedules;
SELECT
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
JOIN faculty_exam_papers p
    ON es.paper_id = p.paper_id
ORDER BY es.exam_date, es.start_time;

SHOW TABLES;
SELECT
    user_id,
    role_id,
    department_id,
    program_id,
    full_name,
    email,
    status
FROM users
ORDER BY user_id;
SELECT
    program_id,
    department_id,
    program_name
FROM programs
ORDER BY program_id;
DESCRIBE courses;
SELECT * FROM courses;
DESCRIBE programs;
DESCRIBE courses;
 DESCRIBE student_results;
 USE blockchain_exam_system;
 DESCRIBE semesters;
 SELECT * FROM semesters;
 DESCRIBE faculty_exam_papers;
 SELECT
    paper_id,
    faculty_id,
    course_id,
    semester_id,
    course_code,
    course_name,
    exam_type,
    total_marks,
    status
FROM faculty_exam_papers
ORDER BY paper_id;
USE blockchain_exam_system;

CREATE TABLE plos (
    plo_id INT AUTO_INCREMENT PRIMARY KEY,
    program_id INT NOT NULL,
    plo_code VARCHAR(20) NOT NULL,
    plo_description VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_plo_program
        FOREIGN KEY (program_id)
        REFERENCES programs(program_id)
        ON DELETE CASCADE,

    CONSTRAINT unique_program_plo
        UNIQUE (program_id, plo_code)
);
CREATE TABLE clos (
    clo_id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    clo_code VARCHAR(20) NOT NULL,
    clo_description VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_clo_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id)
        ON DELETE CASCADE,

    CONSTRAINT unique_course_clo
        UNIQUE (course_id, clo_code)
);
USE blockchain_exam_system;

CREATE TABLE clo_plo_mapping (
    mapping_id INT AUTO_INCREMENT PRIMARY KEY,

    clo_id INT NOT NULL,
    plo_id INT NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_mapping_clo
        FOREIGN KEY (clo_id)
        REFERENCES clos(clo_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_mapping_plo
        FOREIGN KEY (plo_id)
        REFERENCES plos(plo_id)
        ON DELETE CASCADE,

    CONSTRAINT unique_clo_plo
        UNIQUE (clo_id, plo_id)
);
DESCRIBE clo_plo_mapping;
SELECT
    mapping_id,
    clo_id,
    plo_id,
    created_at
FROM clo_plo_mapping;
SELECT
    paper_id,
    course_code,
    exam_type,
    total_marks,
    status
FROM faculty_exam_papers
ORDER BY paper_id DESC;
DESCRIBE clos;
DESCRIBE plos;
SELECT * FROM clos;
SELECT * FROM plos;
INSERT INTO plos
(program_id, plo_code, plo_description)
VALUES
(1, 'PLO1', 'Apply knowledge of computing and information technology to solve technical problems'),
(1, 'PLO2', 'Analyze and design solutions to information technology problems'),
(1, 'PLO3', 'Communicate technical solutions effectively using appropriate tools');
SELECT * FROM plos;
INSERT INTO clos
(course_id, clo_code, clo_description)
VALUES
(3, 'CLO1', 'Explain fundamental concepts and technologies used in web engineering'),
(3, 'CLO2', 'Design and develop functional web applications using appropriate technologies'),
(3, 'CLO3', 'Apply web engineering techniques to develop and evaluate web-based solutions');
SELECT
    c.clo_id,
    c.clo_code,
    c.course_id,
    co.course_code,
    co.course_name,
    c.clo_description
FROM clos c
JOIN courses co
    ON c.course_id = co.course_id
WHERE c.course_id = 3;
DESCRIBE clo_plo_mapping;