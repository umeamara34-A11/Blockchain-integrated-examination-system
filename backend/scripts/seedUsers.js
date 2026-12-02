require("dotenv").config();
const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");

async function seedUsers() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    const users = [
        {
            role_id: 1,
            department_id: null,
            program_id: null,
            full_name: "System Administrator",
            email: "admin@test.com",
            password: "Admin@123"
        },
        {
            role_id: 2,
            department_id: 1,
            program_id: 1,
            full_name: "Faculty Member",
            email: "faculty@test.com",
            password: "Faculty@123"
        },
        {
            role_id: 3,
            department_id: 1,
            program_id: 1,
            full_name: "Head of Department",
            email: "hod@test.com",
            password: "HOD@123"
        },
        {
            role_id: 4,
            department_id: null,
            program_id: null,
            full_name: "Exam Cell Officer",
            email: "examcell@test.com",
            password: "ExamCell@123"
        },
        {
            role_id: 5,
            department_id: 1,
            program_id: 1,
            full_name: "Student User",
            email: "student@test.com",
            password: "Student@123"
        }
    ];

    for (const user of users) {

        const [existing] = await connection.query(
            "SELECT user_id FROM users WHERE email = ?",
            [user.email]
        );

        if (existing.length > 0) {
            console.log(`${user.email} already exists.`);
            continue;
        }

        const hashedPassword = await bcrypt.hash(user.password, 10);

        await connection.query(
            `INSERT INTO users
            (role_id, department_id, program_id, full_name, email, password)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                user.role_id,
                user.department_id,
                user.program_id,
                user.full_name,
                user.email,
                hashedPassword
            ]
        );

        console.log(`${user.email} inserted successfully.`);
    }

    await connection.end();

    console.log("\nDatabase seeding completed.");
}

seedUsers().catch(console.error);