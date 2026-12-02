// Adds the test data the Exam Cell and Student modules need. Safe to run more than once.
// Run from D:\FYP\backend:  node scripts/seedExamData.js
require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("../config/db");

(async () => {
    // 1. An invigilator account (role 6)
    const [users] = await db.query("SELECT user_id FROM users WHERE email = ?", ["invigilator@test.com"]);

    if (users.length === 0) {
        const hashedPassword = await bcrypt.hash("Invigilator@123", 10);

        await db.query(
            `INSERT INTO users (role_id, full_name, email, password)
             VALUES (6, 'Test Invigilator', 'invigilator@test.com', ?)`,
            [hashedPassword]
        );

        console.log("invigilator@test.com created");
    } else {
        console.log("invigilator@test.com already exists");
    }

    // 2. Two rooms
    const rooms = [
        ["Room 101", "Main Building", 30],
        ["Room 102", "Main Building", 40]
    ];

    for (const [name, building, capacity] of rooms) {
        const [found] = await db.query("SELECT room_id FROM rooms WHERE room_name = ?", [name]);

        if (found.length === 0) {
            await db.query(
                "INSERT INTO rooms (room_name, building, capacity) VALUES (?, ?, ?)",
                [name, building, capacity]
            );
            console.log(name + " created");
        } else {
            console.log(name + " already exists");
        }
    }

    // 3. A registration number for the test student (shown on the roll slip)
    await db.query(
        `UPDATE users SET registration_no = 'RCF-TEST-001'
         WHERE email = 'student@test.com' AND registration_no IS NULL`
    );

    console.log("Done.");
    await db.end();
})().catch(error => {
    console.error("Seed failed:", error.message);
    process.exit(1);
});
