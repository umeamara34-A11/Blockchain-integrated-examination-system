USE blockchain_exam_system;
CREATE TABLE faculty_exam_papers (
    paper_id INT AUTO_INCREMENT PRIMARY KEY,
    faculty_id INT NOT NULL,
    course_code VARCHAR(20) NOT NULL,
    course_name VARCHAR(150) NOT NULL,
    semester VARCHAR(20) NOT NULL,
    exam_type VARCHAR(50) NOT NULL,
    total_marks INT NOT NULL,
    file_path VARCHAR(255),
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_faculty_exam_paper
        FOREIGN KEY (faculty_id)
        REFERENCES users(user_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

SELECT * FROM faculty_exam_papers
ORDER BY paper_id DESC;
DESCRIBE clos;
DESCRIBE plos;
DESCRIBE clo_plo_mapping;
USE blockchain_exam_system;
CREATE TABLE clos_backup_before_taxonomy AS
SELECT * FROM clos;
ALTER TABLE clos
ADD COLUMN taxonomy_level VARCHAR(20) NULL,
ADD COLUMN taxonomy_keywords VARCHAR(500) NULL;
DESCRIBE clos;
USE blockchain_exam_system;