const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

// Stop early, with a clear message, if .env is incomplete
require("./config/checkEnv")();

const db = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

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
// SECURITY MIDDLEWARE
// =====================================================

// Safe HTTP headers (also hides "X-Powered-By: Express")
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Only the listed frontend addresses may call the API (empty list = allow all)
const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

if (allowedOrigins.length === 0) {
    console.warn("WARNING: CORS_ORIGIN is not set, so any website can call this API.");
}
app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined));

// Rate limits. Counted per IP address.
const makeLimiter = (windowMs, limit, message, extra = {}) =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message },
        ...extra
    });

// Everything: 300 requests per minute
app.use(makeLimiter(60 * 1000, 300, "Too many requests. Please slow down."));

// Login: only FAILED attempts count, 10 per 15 minutes
app.use("/api/users/login", makeLimiter(
    15 * 60 * 1000, 10, "Too many failed login attempts. Try again in 15 minutes.",
    { skipSuccessfulRequests: true }
));

// Sign-up: 30 per hour
app.use("/api/users/register", makeLimiter(
    60 * 60 * 1000, 30, "Too many sign-ups from this address. Try again later."
));

// Public verification portal (no login needed): 30 per minute
app.use("/api/public/verify", makeLimiter(
    60 * 1000, 30, "Too many verification requests. Try again in a minute."
));

// Read JSON / form bodies (small limit; PDFs go through multer, not here)
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// One line per request in the console: method, path, status, time
app.use((req, res, next) => {
    const started = Date.now();
    res.on("finish", () => {
        console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
});

// =====================================================
// TEST AND HEALTH ROUTES
// =====================================================

app.get("/", (req, res) => {
    res.json({
        message:
            "Blockchain Integrated Examination & Paper Vetting System API is running"
    });
});

app.get("/health", async (req, res) => {
    try {
        await db.query("SELECT 1");
        res.json({ status: "ok", database: "connected" });
    } catch (error) {
        res.status(503).json({ status: "error", database: "unreachable" });
    }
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
app.use("/api/assignments", require("./routes/assignmentRoutes"));

// =====================================================
// RESULT & MARKS ROUTES
// =====================================================

app.use("/api/results", resultRoutes);

// =====================================================
// VALIDATION, CURRICULUM, SECURITY AND PUBLIC VERIFY ROUTES
// =====================================================

app.use("/api", validationRoutes);

// =====================================================
// ERRORS (must stay last)
// =====================================================

app.use(notFound);
app.use(errorHandler);

// =====================================================
// START SERVER
// =====================================================

const PORT = process.env.PORT || 5000;

async function start() {
    // Do not start if the database is not reachable
    try {
        await db.query("SELECT 1");
        console.log("Database connected");
    } catch (error) {
        console.error("Cannot connect to MySQL:", error.message);
        console.error("Check that MySQL is running and that DB_* values in .env are correct.");
        process.exit(1);
    }

    const server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });

    // Close the server and database cleanly on Ctrl+C
    const shutdown = (signal) => {
        console.log(`${signal} received. Shutting down...`);
        server.close(async () => {
            try { await db.end(); } catch (e) { /* ignore */ }
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
}

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
});
process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    process.exit(1);
});

start();