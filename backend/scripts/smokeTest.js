// Read-only health check of the whole system (changes nothing).
// Usage (server must be running):  node scripts/smokeTest.js [paper_id]
const BASE = "http://localhost:5000";
const PAPER = process.argv[2] || "6";
const USERS = {
  admin:   ["admin@test.com", "Admin@123"],
  faculty: ["faculty@test.com", "Faculty@123"],
  hod:     ["hod@test.com", "HOD@123"],
  cell:    ["examcell@test.com", "ExamCell@123"],
  student: ["student@test.com", "Student@123"],
};
let pass = 0, fail = 0;
const t = {};
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "PASS  " : "FAIL  ") + name + (cond ? "" : "  " + extra)); };

async function call(method, path, token, body) {
  try {
    const r = await fetch(BASE + path, {
      method,
      headers: { ...(token ? { Authorization: "Bearer " + token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let j = null; try { j = await r.json(); } catch {}
    return { s: r.status, j };
  } catch (e) { return { s: 0, j: null, err: e.message }; }
}

(async () => {
  const ping = await call("GET", "/api/papers/my-papers");
  if (ping.s === 0) { console.log("Server is not running on " + BASE + ". Start it with: npm run dev"); process.exit(1); }

  console.log("-- Login and roles");
  for (const [role, [email, password]] of Object.entries(USERS)) {
    const r = await call("POST", "/api/users/login", null, { email, password });
    t[role] = r.j && r.j.token;
    ok(`login as ${role}`, r.s === 200 && !!t[role], `status ${r.s}`);
  }

  console.log("-- Access control");
  ok("no token is refused (401)", (await call("GET", "/api/papers/pending")).s === 401);
  ok("student cannot see pending papers (403)", (await call("GET", "/api/papers/pending", t.student)).s === 403);
  ok("student cannot see curriculum (403)", (await call("GET", "/api/curriculum/courses", t.student)).s === 403);
  ok("faculty cannot see pending papers (403)", (await call("GET", "/api/papers/pending", t.faculty)).s === 403);
  ok("faculty cannot approve papers (403)", (await call("PATCH", "/api/papers/review/" + PAPER, t.faculty, { status: "Approved" })).s === 403);

  console.log("-- Curriculum");
  for (const role of ["faculty", "hod", "admin", "cell"]) {
    const r = await call("GET", "/api/curriculum/courses", t[role]);
    const n = r.j && Array.isArray(r.j.data) ? r.j.data.length : 0;
    ok(`${role} can list courses (${n} found, expect 70+)`, r.s === 200 && n >= 70, `status ${r.s}`);
  }
  const plos = await call("GET", "/api/curriculum/plos", t.faculty);
  ok("PLOs load", plos.s === 200 && plos.j && plos.j.data && plos.j.data.length >= 10, `status ${plos.s}`);

  console.log("-- Paper flow");
  ok("faculty can list own papers", (await call("GET", "/api/papers/my-papers", t.faculty)).s === 200);
  ok("HOD can list pending papers", (await call("GET", "/api/papers/pending", t.hod)).s === 200);
  ok("exam cell can list approved papers", (await call("GET", "/api/papers/approved", t.cell)).s === 200);
  const rep = await call("GET", `/api/papers/${PAPER}/report`, t.hod);
  ok(`CLO/PLO report for paper ${PAPER}`, rep.s === 200 && rep.j && rep.j.clo_coverage && rep.j.clo_coverage.length > 0, `status ${rep.s}`);

  console.log("-- Security");
  const ver = await call("GET", `/api/papers/${PAPER}/verify`, t.hod);
  ok(`paper ${PAPER} verifies as untampered`, ver.s === 200 && ver.j && ver.j.verified === true, JSON.stringify(ver.j && ver.j.checks));
  ok("student cannot verify papers (403)", (await call("GET", `/api/papers/${PAPER}/verify`, t.student)).s === 403);
  ok("unknown paper gives 404", (await call("GET", "/api/papers/999999/verify", t.hod)).s === 404);


  console.log("-- PDF download and public verification");
  const rawGet = async (path, token) => {
    try { const r = await fetch(BASE + path, { headers: token ? { Authorization: "Bearer " + token } : {} });
          return { s: r.status, type: r.headers.get("content-type") || "", buf: Buffer.from(await r.arrayBuffer()) }; }
    catch (e) { return { s: 0, type: "", buf: Buffer.alloc(0) }; }
  };
  const dl = await rawGet(`/api/papers/${PAPER}/download`, t.hod);
  ok("HOD can open the paper PDF", dl.s === 200 && dl.type.includes("application/pdf") && dl.buf.subarray(0, 4).toString() === "%PDF", `status ${dl.s}`);
  ok("student cannot open the paper PDF (403)", (await rawGet(`/api/papers/${PAPER}/download`, t.student)).s === 403);
  const upload = async (bytes) => {
    const fd = new FormData();
    fd.append("document", new Blob([bytes], { type: "application/pdf" }), "paper.pdf");
    const r = await fetch(BASE + "/api/public/verify", { method: "POST", body: fd });
    let j = null; try { j = await r.json(); } catch {}
    return { s: r.status, j };
  };
  const good = await upload(dl.buf);
  ok("public portal: the real paper is Authentic (no login)", good.s === 200 && good.j && good.j.result === "Authentic", JSON.stringify(good.j));
  const edited = await upload(Buffer.concat([dl.buf, Buffer.from("EDITED")]));
  ok("public portal: an edited copy is not Authentic", edited.s === 200 && edited.j && edited.j.result !== "Authentic", JSON.stringify(edited.j));

  console.log(`\nResult: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
