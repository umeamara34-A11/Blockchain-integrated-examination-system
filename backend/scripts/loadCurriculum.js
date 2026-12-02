// Loads the BSIT curriculum (PLOs, courses, CLOs, CLO->PLO links) into MySQL.
// Safe to run more than once. Nothing is deleted (demo courses stay).
// Usage (from D:\FYP\backend):  node scripts/loadCurriculum.js   [--program 1]
const path = require("path");
const db = require("../config/db");
const data = require("./curriculum.json");

const DOMAIN_LETTER = { Cognitive: "C", Psychomotor: "P", Affective: "A" };

async function pickProgram(conn) {
    const arg = process.argv.indexOf("--program");
    if (arg > -1) return Number(process.argv[arg + 1]);
    const [rows] = await conn.query("SELECT * FROM programs");
    if (rows.length === 0) throw new Error("No program found in the programs table");
    const hit = rows.find(r => Object.values(r).some(v => /information\s*technology|bsit/i.test(String(v))));
    return (hit || rows[0]).program_id;
}

async function main() {
    const conn = await db.getConnection();
    try {
        const [cols] = await conn.query("SHOW COLUMNS FROM clos");
        const hasTaxonomy = cols.some(c => c.Field === "taxonomy_level");

        await conn.beginTransaction();
        const program_id = await pickProgram(conn);
        console.log(`Using program_id ${program_id}${hasTaxonomy ? " (taxonomy column found)" : ""}`);

        // 1) PLOs  (PLO1..PLO10)
        const ploId = {};
        for (const p of data.plos) {
            const code = `PLO${p.plo_no}`;
            const text = `${p.title}: ${p.description}`.slice(0, 500);
            const [ex] = await conn.query(
                "SELECT plo_id FROM plos WHERE program_id = ? AND plo_code = ?", [program_id, code]);
            if (ex.length) {
                await conn.query("UPDATE plos SET plo_description = ? WHERE plo_id = ?", [text, ex[0].plo_id]);
                ploId[p.plo_no] = ex[0].plo_id;
            } else {
                const [r] = await conn.query(
                    "INSERT INTO plos (program_id, plo_code, plo_description) VALUES (?, ?, ?)",
                    [program_id, code, text]);
                ploId[p.plo_no] = r.insertId;
            }
        }

        // 2) Courses, CLOs and CLO->PLO links
        let nCourses = 0, nClos = 0, nLinks = 0;
        for (const c of data.courses) {
            const [ex] = await conn.query("SELECT course_id FROM courses WHERE course_code = ?", [c.course_code]);
            let course_id;
            if (ex.length) {
                course_id = ex[0].course_id;
                await conn.query(
                    "UPDATE courses SET course_name = ?, credit_hours = ?, program_id = ? WHERE course_id = ?",
                    [c.course_name, c.credit_hours, program_id, course_id]);
            } else {
                const [r] = await conn.query(
                    "INSERT INTO courses (program_id, course_code, course_name, credit_hours) VALUES (?, ?, ?, ?)",
                    [program_id, c.course_code, c.course_name, c.credit_hours]);
                course_id = r.insertId;
            }
            nCourses++;

            for (const k of c.clos) {
                const code = `CLO${k.clo_no}`;
                const desc = k.description.slice(0, 500);
                const tax = `${DOMAIN_LETTER[k.domain] || "C"}${k.taxonomy}`;
                const [exC] = await conn.query(
                    "SELECT clo_id FROM clos WHERE course_id = ? AND clo_code = ?", [course_id, code]);
                let clo_id;
                if (exC.length) {
                    clo_id = exC[0].clo_id;
                    if (hasTaxonomy) {
                        await conn.query("UPDATE clos SET clo_description = ?, taxonomy_level = ? WHERE clo_id = ?", [desc, tax, clo_id]);
                    } else {
                        await conn.query("UPDATE clos SET clo_description = ? WHERE clo_id = ?", [desc, clo_id]);
                    }
                } else if (hasTaxonomy) {
                    const [r] = await conn.query(
                        "INSERT INTO clos (course_id, clo_code, clo_description, taxonomy_level) VALUES (?, ?, ?, ?)",
                        [course_id, code, desc, tax]);
                    clo_id = r.insertId;
                } else {
                    const [r] = await conn.query(
                        "INSERT INTO clos (course_id, clo_code, clo_description) VALUES (?, ?, ?)",
                        [course_id, code, desc]);
                    clo_id = r.insertId;
                }
                nClos++;

                for (const p of k.plos) {
                    const [exM] = await conn.query(
                        "SELECT mapping_id FROM clo_plo_mapping WHERE clo_id = ? AND plo_id = ?", [clo_id, ploId[p]]);
                    if (!exM.length) {
                        await conn.query("INSERT INTO clo_plo_mapping (clo_id, plo_id) VALUES (?, ?)", [clo_id, ploId[p]]);
                        nLinks++;
                    }
                }
            }
        }
        await conn.commit();

        const [[a]] = await conn.query("SELECT COUNT(*) n FROM plos");
        const [[b]] = await conn.query("SELECT COUNT(*) n FROM courses");
        const [[d]] = await conn.query("SELECT COUNT(*) n FROM clos");
        const [[e]] = await conn.query("SELECT COUNT(*) n FROM clo_plo_mapping");
        console.log(`Loaded this run: ${nCourses} courses, ${nClos} CLOs (${nLinks} new CLO-PLO links)`);
        console.log(`Database now has: ${a.n} PLOs, ${b.n} courses, ${d.n} CLOs, ${e.n} CLO-PLO links`);
    } catch (err) {
        await conn.rollback();
        console.error("FAILED - nothing was changed:", err.message);
        process.exitCode = 1;
    } finally {
        conn.release();
        await db.end();
    }
}
main();
