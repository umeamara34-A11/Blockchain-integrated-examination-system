// Result & marksheet workflow: Draft -> Submitted -> Approved (HOD signature + ledger) -> Published.
exports.up = async (db, h) => {
    await h.addColumn("student_results", "percentage", "DECIMAL(5,2) NULL");
    await h.addColumn("student_results", "rejection_reason", "VARCHAR(255) NULL");
    await h.addColumn("student_results", "signer_key_fp", "CHAR(64) NULL");
    await h.addColumn("student_results", "submitted_at", "DATETIME NULL");
    await h.addColumn("student_results", "approved_at", "DATETIME NULL");
    await h.addColumn("student_results", "published_at", "DATETIME NULL");
    await h.addColumn("student_results", "published_by", "INT NULL");

    // Fill course / semester / marks of old rows from their paper, and the grade from grading_scheme
    await db.query(`UPDATE student_results sr
        JOIN faculty_exam_papers p ON p.paper_id = sr.paper_id
        SET sr.course_id = COALESCE(sr.course_id, p.course_id),
            sr.semester_id = COALESCE(sr.semester_id, p.semester_id),
            sr.marks_obtained = COALESCE(sr.marks_obtained, sr.obtained_marks),
            sr.total_marks = COALESCE(sr.total_marks, p.total_marks)
        WHERE sr.paper_id IS NOT NULL`);
    await db.query(`UPDATE student_results sr
        SET sr.percentage = ROUND(sr.marks_obtained / sr.total_marks * 100, 2)
        WHERE sr.percentage IS NULL AND sr.total_marks > 0 AND sr.marks_obtained IS NOT NULL`);
    await db.query(`UPDATE student_results sr
        JOIN grading_scheme g ON g.grade_id = (
            SELECT g2.grade_id FROM grading_scheme g2 WHERE g2.min_percentage <= sr.percentage
            ORDER BY g2.min_percentage DESC LIMIT 1)
        SET sr.grade = g.grade_letter, sr.grade_points = g.grade_points
        WHERE sr.percentage IS NOT NULL AND sr.status = 'Draft' AND sr.grade_points IS NULL`);
};
