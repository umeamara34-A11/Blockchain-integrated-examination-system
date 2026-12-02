// Department rule for HODs: a HOD may only work with papers of faculty in their own department.
const db = require("../config/db");

// true only when the HOD and the faculty member both have a department and it is the same one.
// A HOD with no department is allowed nothing.
async function hodSameDepartment(hodId, facultyId) {
    const [rows] = await db.query(
        `SELECT h.department_id AS hod_department, f.department_id AS faculty_department
         FROM users h JOIN users f ON f.user_id = ?
         WHERE h.user_id = ?`,
        [facultyId, hodId]
    );
    if (rows.length === 0) return false;
    return rows[0].hod_department !== null &&
           rows[0].hod_department === rows[0].faculty_department;
}

module.exports = { hodSameDepartment };
