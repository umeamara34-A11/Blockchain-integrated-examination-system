import { FiAward, FiCheckCircle, FiDownload, FiShield, FiTrendingUp } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, Empty, Hash, PageHeader, Stat, fmtDate, useApi, useToast } from "../../ui";

export default function Results() {
  const toast = useToast();
  const st = useApi(() => api.get("/api/results/my-results"));
  const ms = useApi(() => api.get("/api/results/my-marksheets"));
  const msFor = (sid) => (ms.data?.marksheets || []).find((m) => m.semester_id === sid);
  const download = (m) => api.download(`/api/results/marksheets/${m.marksheet_id}/pdf`, `marksheet-${m.verification_code}.pdf`).catch((e) => toast.error(e.message));

  return (
    <div className="page">
      <PageHeader eyebrow="Academics" title="My results" subtitle="Published results, GPA and verifiable marksheets." />
      <Async state={st}>
        {({ results, gpa, cgpa }) => {
          const bySem = [];
          for (const r of results) {
            let g = bySem.find((x) => x.id === r.semester_id);
            if (!g) { g = { id: r.semester_id, name: r.semester_name, rows: [] }; bySem.push(g); }
            g.rows.push(r);
          }
          const passed = results.filter((r) => String(r.result_status).toLowerCase() === "pass").length;
          const credits = gpa.reduce((s, g) => s + Number(g.semester_credit_hours), 0);
          return (
            <>
              <div className="grid grid-3 mb-16">
                <Stat icon={<FiTrendingUp />} label="CGPA" value={cgpa !== null && cgpa !== undefined ? Number(cgpa).toFixed(2) : "—"} />
                <Stat icon={<FiAward />} tone="green" label="Credit hours" value={credits} />
                <Stat icon={<FiCheckCircle />} tone="pink" label="Courses passed" value={`${passed}/${results.length}`} />
              </div>
              {bySem.length === 0 ? <div className="card"><Empty icon={<FiTrendingUp />} title="No results yet">Results appear here once the Exam Cell publishes them.</Empty></div> : bySem.map((s) => {
                const g = gpa.find((x) => x.semester_id === s.id);
                const m = msFor(s.id);
                return (
                  <Card key={s.id} className="mb-16" title={s.name}
                    actions={<div className="row gap-6">
                      {g && <Badge tone="brand">GPA {Number(g.gpa).toFixed(2)}</Badge>}
                      {g && <Badge>CGPA {Number(g.cgpa).toFixed(2)}</Badge>}
                      {m && <button className="btn btn-sm btn-primary" onClick={() => download(m)}><FiDownload /> Marksheet PDF</button>}
                    </div>} pad={false}>
                    <div className="table-wrap"><table className="table">
                      <thead><tr><th>Course</th><th>Exam</th><th>Marks</th><th>Grade</th><th>Points</th><th>Ledger</th></tr></thead>
                      <tbody>{s.rows.map((r) => (
                        <tr key={r.result_id}>
                          <td><b>{r.course_code}</b><div className="fs-12 faint">{r.course_name} · {r.credit_hours} cr</div></td>
                          <td><Badge tone="brand">{r.exam_type || "—"}</Badge></td>
                          <td>{Number(r.obtained_marks)}/{Number(r.total_marks)} <span className="faint fs-12">({Number(r.percentage).toFixed(1)}%)</span></td>
                          <td><Badge tone={r.grade === "F" ? "danger" : "success"}>{r.grade}</Badge></td>
                          <td>{Number(r.grade_points).toFixed(2)}</td>
                          <td>{r.ledger_anchored ? <div><Badge tone="success"><FiShield /> Verified</Badge><div className="fs-12 faint"><Hash value={r.result_hash} /> · block {r.block_number}</div></div> : <span className="faint">—</span>}</td>
                        </tr>))}</tbody>
                    </table></div>
                    {m && <div className="faint fs-12" style={{ padding: "10px 18px" }}>Marksheet {m.verification_code} issued {fmtDate(m.issued_at)}. Anyone can verify it at the public portal.</div>}
                  </Card>
                );
              })}
            </>
          );
        }}
      </Async>
    </div>
  );
}
