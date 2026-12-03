const crypto = require("crypto");
const db = require("../config/db");
const { verifyChain, checkAnchor, saveAnchor } = require("../services/securityService");

// =====================================================
// LEDGER AND AUDIT TRAIL
// Shows the hash chain, checks it, and exports the audit log.
// =====================================================

const GENESIS = "0".repeat(64);

// Checks the audit log chain: every row must contain the hash of the row before it
const checkAuditChain = async () => {
    const [logs] = await db.query(
        `SELECT log_id, user_id, action, entity_type, entity_id, details,
                previous_log_hash, log_hash
         FROM audit_logs
         WHERE log_hash IS NOT NULL
         ORDER BY log_id`
    );

    let previous = GENESIS;

    for (const log of logs) {
        const expected = crypto
            .createHash("sha256")
            .update(
                [
                    log.previous_log_hash,
                    log.user_id,
                    log.action,
                    log.entity_type,
                    log.entity_id,
                    log.details
                ].join("|")
            )
            .digest("hex");

        if (log.previous_log_hash !== previous || expected !== log.log_hash) {
            return { intact: false, checked: logs.length, broken_at_log_id: log.log_id };
        }

        previous = log.log_hash;
    }

    return { intact: true, checked: logs.length, broken_at_log_id: null };
};


// =====================================================
// LIST THE LATEST LEDGER BLOCKS
// =====================================================

const getBlocks = async (req, res) => {
    try {
        // Show 50 blocks unless asked otherwise, never more than 200
        const limit = Math.min(Number(req.query.limit) || 50, 200);

        const [blocks] = await db.query(
            `SELECT tx_id, block_number, document_type, reference_id,
                    document_hash, tx_hash, status, submitted_by, created_at
             FROM blockchain_transactions
             WHERE network = 'LocalHashChain'
             ORDER BY tx_id DESC
             LIMIT ?`,
            [limit]
        );

        res.status(200).json({
            message: "Ledger blocks retrieved successfully",
            blocks: blocks
        });

    } catch (error) {
        console.error("Get blocks error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve ledger blocks"
        });
    }
};


// =====================================================
// CHECK THE WHOLE LEDGER AND THE AUDIT TRAIL
// =====================================================

const verifyLedger = async (req, res) => {
    try {
        const ledger = await verifyChain(db);
        const audit = await checkAuditChain();
        const anchor = await checkAnchor(db);
        if (ledger.intact && audit.intact) await saveAnchor();   // move the anchor forward

        // How many blocks of each kind
        const [counts] = await db.query(
            `SELECT document_type, COUNT(*) AS total
             FROM blockchain_transactions
             WHERE network = 'LocalHashChain'
             GROUP BY document_type`
        );

        res.status(200).json({
            message: "Ledger checked",
            verified: ledger.intact && audit.intact && anchor.ok,
            anchor: anchor,
            ledger: ledger,
            audit_trail: audit,
            blocks_by_type: counts
        });

    } catch (error) {
        console.error("Verify ledger error:", error.message);

        res.status(500).json({
            message: "Failed to check the ledger"
        });
    }
};


// =====================================================
// ADMIN: VIEW THE AUDIT TRAIL (optional filters)
// =====================================================

const getAuditLogs = async (req, res) => {
    try {
        const limit = Math.min(Number(req.query.limit) || 100, 500);

        let sql =
            `SELECT log_id, user_id, action, entity_type, entity_id,
                    details, ip_address, created_at
             FROM audit_logs`;

        const conditions = [];
        const params = [];

        if (req.query.action) {
            conditions.push("action = ?");
            params.push(req.query.action);
        }

        if (req.query.entity_type) {
            conditions.push("entity_type = ?");
            params.push(req.query.entity_type);
        }

        if (conditions.length > 0) {
            sql += " WHERE " + conditions.join(" AND ");
        }

        sql += " ORDER BY log_id DESC LIMIT ?";
        params.push(limit);

        const [logs] = await db.query(sql, params);

        res.status(200).json({
            message: "Audit logs retrieved successfully",
            logs: logs
        });

    } catch (error) {
        console.error("Get audit logs error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve audit logs"
        });
    }
};


// =====================================================
// ADMIN: EXPORT THE AUDIT TRAIL AS A CSV FILE
// =====================================================

// Shared filter: semester_id (uses its start/end dates), from, to (YYYY-MM-DD)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
async function auditRange(query) {
    let from = null, to = null;
    if (query.semester_id) {
        const [s] = await db.query("SELECT start_date, end_date FROM semesters WHERE semester_id = ?", [Number(query.semester_id)]);
        if (!s.length) return { error: "Semester not found" };
        const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        from = iso(new Date(s[0].start_date)); to = iso(new Date(s[0].end_date));
    }
    if (query.from) { if (!DATE_RE.test(query.from)) return { error: "from must be YYYY-MM-DD" }; from = query.from; }
    if (query.to) { if (!DATE_RE.test(query.to)) return { error: "to must be YYYY-MM-DD" }; to = query.to; }
    const where = [], params = [];
    if (from) { where.push("created_at >= ?"); params.push(from + " 00:00:00"); }
    if (to) { where.push("created_at < DATE_ADD(?, INTERVAL 1 DAY)"); params.push(to); }
    return { clause: where.length ? "WHERE " + where.join(" AND ") : "", params, from, to };
}

const exportAuditLogs = async (req, res) => {
    try {
        const range = await auditRange(req.query);
        if (range.error) return res.status(400).json({ message: range.error });
        const [logs] = await db.query(
            `SELECT log_id, user_id, action, entity_type, entity_id,
                    details, ip_address, created_at
             FROM audit_logs ${range.clause}
             ORDER BY log_id
             LIMIT 5000`, range.params
        );

        if (req.query.format === "json") {
            res.set({
                "Content-Type": "application/json",
                "Content-Disposition": 'attachment; filename="audit-logs.json"'
            });
            return res.send(JSON.stringify({ from: range.from, to: range.to, count: logs.length, logs }, null, 2));
        }

        // Put every value in quotes so commas inside a value do not break the file
        const quote = (value) => {
            if (value === null || value === undefined) {
                return '""';
            }
            return '"' + String(value).replace(/"/g, '""') + '"';
        };

        const lines = ["log_id,user_id,action,entity_type,entity_id,details,ip_address,created_at"];

        logs.forEach(log => {
            lines.push(
                [
                    log.log_id,
                    log.user_id,
                    log.action,
                    log.entity_type,
                    log.entity_id,
                    log.details,
                    log.ip_address,
                    log.created_at
                ].map(quote).join(",")
            );
        });

        res.set({
            "Content-Type": "text/csv",
            "Content-Disposition": 'attachment; filename="audit-logs.csv"'
        });
        res.send(lines.join("\n"));
    } catch (error) {
        console.error("Audit export error:", error.message);
        res.status(500).json({ message: "Could not export the audit logs" });
    }
};

// GET /api/audit-logs/summary?semester_id=&from=&to=  : counts per action
const auditSummary = async (req, res) => {
    try {
        const range = await auditRange(req.query);
        if (range.error) return res.status(400).json({ message: range.error });
        const [rows] = await db.query(
            `SELECT action, COUNT(*) AS count FROM audit_logs ${range.clause}
             GROUP BY action ORDER BY count DESC, action`, range.params);
        res.json({ success: true, from: range.from, to: range.to,
            total: rows.reduce((s, r) => s + r.count, 0), actions: rows });
    } catch (error) {
        console.error("Audit summary error:", error.message);
        res.status(500).json({ message: "Could not build the audit summary" });
    }
};

module.exports = {
    getBlocks,
    verifyLedger,
    getAuditLogs,
    exportAuditLogs,
    auditSummary
};
