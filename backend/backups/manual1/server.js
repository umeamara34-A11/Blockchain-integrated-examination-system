const express = require("express");
const cors = require("cors");
require("dotenv").config();

// =====================================================
// IMPORT ROUTES
// =====================================================

const userRoutes = require("./routes/userRoutes");
const paperRoutes = require("./routes/paperRoutes");
const examRoutes = require("./routes/examRoutes");
const studentRoutes = require("./routes/studentRoutes");
const resultRoutes = require("./routes/resultRoutes");
const validationRoutes = require("./routes/validationRoutes");

const app = express();

// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());

// Read JSON request body
app.use(express.json());

// Read URL-encoded request body
app.use(express.urlencoded({ extended: true }));

// =====================================================
// TEST ROUTE
// =====================================================

app.get("/", (req, res) => {
    res.json({
        message:
            "Blockchain Integrated Examination & Paper Vetting System API is running"
    });
});

// =====================================================
// USER & AUTHENTICATION ROUTES
// =====================================================

app.use("/api/users", userRoutes);

// =====================================================
// EXAMINATION PAPER ROUTES
// =====================================================

app.use("/api/papers", paperRoutes);

// =====================================================
// EXAM SCHEDULING ROUTES
// =====================================================

app.use("/api/exams", examRoutes);
app.use("/api/exams", require("./routes/examCellRoutes"));

// =====================================================
// STUDENT ROUTES
// =====================================================

app.use("/api/students", studentRoutes);
app.use("/api/students", require("./routes/studentExamRoutes"));

// =====================================================
// INVIGILATOR, LEDGER AND ADMIN ROUTES
// =====================================================

app.use("/api/invigilator", require("./routes/invigilatorRoutes"));
app.use("/api", require("./routes/ledgerRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

// =====================================================
// RESULT & MARKS ROUTES
// =====================================================

app.use("/api/results", resultRoutes);

// =====================================================
// SERVER PORT
// =====================================================

app.use("/api", validationRoutes);

const PORT = process.env.PORT || 5000;

// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});