import { useState } from "react";
import { FiAward, FiCheckCircle, FiDownload, FiFileText, FiSend, FiUpload } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Field, Hash, PageHeader, Stat, fmtDate, useApi, useToast } from "../../ui";
import { StudentPicker } from "./shared";
import "./cell.css";

const TABS = [["enter", "Enter marks"], ["flow", "Drafts & workflow"], ["pub", "Published"], ["ms", "Marksheets"]];

function EnterMarks({ onSaved }) {
  const toast = useToast();
  const papers = useApi(() => api.get("/api/papers/approved"));
  const [paperId, setPaperId] = useState("");
  const [student, setStudent] = useState(null);
  const [marks, setMarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);
  const list = papers.data?.papers || [];
  const paper = list.find((p) => String(p.paper_id) === paperId);
  const bad = marks !== "" && (Number(marks) < 0 || (paper && Number(marks) > Number(paper.total_marks)));

  const save = async () => {
    setBusy(true);
    try {
      const r = await api.post("/api/results", { student_id: student.user_id, paper_id: Number(paperId), obtained_marks: Number(marks) });
      setLast(r); toast.success(r.message); setMarks(""); onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="grid grid-2">
      <Card title="Enter marks">
        <div className="col">
          <Field label="Paper">
            <select className="select" value={paperId} onChange={(e) => setPaperId(e.target.value)}>
              <option value="">Select an approved paper</option>
              {list.map((p) => <option key={p.paper_id} value={p.paper_id}>{p.course_code} - {p.course_name} ({p.exam_type}, {p.total_marks})</option>)}
            </select>
          </Field>
          <StudentPicker value={student} onChange={setStudent} />
          <Field label="Obtained marks" hint={paper ? `Out of ${paper.total_marks}` : undefined} error={bad ? "Marks must be between 0 and the paper total" : undefined}>
            <input className="input" type="number" min="0" step="0.5" max={paper?.total_marks} value={marks} onChange={(e) => setMarks(e.target.value)} />
          </Field>
          <div><button className="btn btn-primary" disabled={!paperId || !student || marks === "" || bad || busy} onClick={save}><FiAward /> {busy ? "Saving..." : "Save as draft"}</button></div>
        </div>
      </Card>
      <Card title="Latest entry">
        {last ? (
          <div className="cell-result">
            <div className="grade">{last.grade}</div>
            <Badge tone={last.result_status === "Pass" ? "success" : "danger"}>{last.result_status}</Badge>
            <div className="muted" style={{ marginTop: 10 }}>{last.obtained_marks} / {last.total_marks} marks ({last.percentage}%) · {last.grade_points} grade points</div>
            <div className="faint fs-13" style={{ marginTop: 6 }}>Draft #{last.result_id}. Submit it for HOD approval in the next tab.</div>
          </div>
        ) : <Empty icon={<FiAward />} title="No result entered yet">The grade from the grading scheme appears here after saving.</Empty>}
      </Card>
    </div>
  );
}

function Workflow({ rows, reload }) {
  const toast = useToast();
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const act = async (path) => {
    setBusy(true);
    try { const r = await api.post(`/api/results/${path}`, { result_ids: sel }); toast.success(r.message); setSel([]); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const selRows = rows.filter((r) => sel.includes(r.result_id));
  const all = (st) => selRows.length > 0 && selRows.every((r) => r.status === st);
  return (
    <Card title="Drafts & workflow" pad={false}
      actions={<div className="row gap-6">
        <button className="btn btn-sm btn-soft" disabled={!all("Draft") || busy} onClick={() => act("submit")}><FiSend /> Submit to HOD</button>
        <button className="btn btn-sm btn-primary" disabled={!all("Approved") || busy} onClick={() => act("publish")}><FiUpload /> Publish</button>
      </div>}>
      <DataTable rows={rows.map((r) => ({ ...r, id: r.result_id }))} empty={<Empty icon={<FiFileText />} title="Nothing in the workflow">Entered results waiting to be submitted, approved or published appear here.</Empty>}
        columns={[
          { key: "sel", header: "", render: (r) => <input type="checkbox" checked={sel.includes(r.result_id)} onChange={() => toggle(r.result_id)} aria-label="Select" /> },
          { key: "student", header: "Student", render: (r) => <div><b>{r.student_name}</b><div className="fs-12 faint">{r.registration_no}</div></div> },
          { key: "course", header: "Course", render: (r) => <div>{r.course_code}<div className="fs-12 faint">{r.semester_name}</div></div> },
          { key: "marks", header: "Marks", render: (r) => `${Number(r.marks_obtained)}/${Number(r.total_marks)}` },
          { key: "grade", header: "Grade", render: (r) => `${r.grade} (${Number(r.grade_points).toFixed(2)})` },
          { key: "status", header: "Status", render: (r) => <div><Badge>{r.status}</Badge>{r.rejection_reason && <div className="fs-12 faint" style={{ marginTop: 4 }}>Rejected: {r.rejection_reason}</div>}</div> },
          { key: "ledger", header: "Ledger", render: (r) => r.ledger_anchored ? <Badge tone="success"><FiCheckCircle /> Anchored</Badge> : <span className="faint">—</span> },
        ]} />
    </Card>
  );
}

function Published({ rows }) {
  return (
    <Card title="Published results" pad={false}>
      <DataTable rows={rows.map((r) => ({ ...r, id: r.result_id }))} empty={<Empty icon={<FiAward />} title="Nothing published yet">Published results appear here with their ledger fingerprint.</Empty>}
        columns={[
          { key: "student", header: "Student", render: (r) => <div><b>{r.student_name}</b><div className="fs-12 faint">{r.registration_no}</div></div> },
          { key: "course_code", header: "Course" }, { key: "semester_name", header: "Semester" },
          { key: "grade", header: "Grade", render: (r) => `${r.grade} (${Number(r.grade_points).toFixed(2)})` },
          { key: "approved_by_name", header: "Approved by" },
          { key: "result_hash", header: "Fingerprint", render: (r) => <Hash value={r.result_hash} /> },
          { key: "published_at", header: "Published", render: (r) => fmtDate(r.published_at) },
        ]} />
    </Card>
  );
}

function Marksheets() {
  const toast = useToast();
  const sems = useApi(() => api.get("/api/lookup/semesters"));
  const [sem, setSem] = useState("");
  const st = useApi(() => (sem ? api.get(`/api/results/marksheets?semester_id=${sem}`) : Promise.resolve({ students: [] })), [sem]);
  const [busy, setBusy] = useState(null);
  const gen = async (student_id) => {
    setBusy(student_id || "all");
    try { const r = await api.post("/api/results/marksheets/generate", { semester_id: Number(sem), student_id }); toast.success(r.message); st.reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };
  const rows = st.data?.students || [];
  return (
    <Card title="Generate marksheets" actions={<button className="btn btn-sm btn-primary" disabled={!sem || busy || rows.length === 0} onClick={() => gen()}><FiFileText /> {busy === "all" ? "Generating..." : "Generate all missing"}</button>} pad={false}>
      <div style={{ padding: 18 }}>
        <Field label="Semester" hint="A PDF with a QR code is created from published results, hashed and recorded on the ledger.">
          <select className="select" value={sem} onChange={(e) => setSem(e.target.value)}>
            <option value="">Select a semester</option>
            {(sems.data?.data || []).map((s) => <option key={s.semester_id} value={s.semester_id}>{s.semester_name}</option>)}
          </select>
        </Field>
      </div>
      {sem && (
        <Async state={st}>{() => (
          <DataTable rows={rows.map((r) => ({ ...r, id: r.student_id }))} empty={<Empty icon={<FiFileText />} title="No published results">Publish results for this semester first.</Empty>}
            columns={[
              { key: "student", header: "Student", render: (r) => <div><b>{r.full_name}</b><div className="fs-12 faint">{r.registration_no}</div></div> },
              { key: "published", header: "Results", render: (r) => `${r.published}/${r.total} published` },
              { key: "gpa", header: "GPA / CGPA", render: (r) => (r.gpa !== null ? `${Number(r.gpa).toFixed(2)} / ${Number(r.cgpa).toFixed(2)}` : "—") },
              { key: "ms", header: "Marksheet", render: (r) => r.marksheet_id ? <div><Badge tone="success">Issued</Badge><div className="fs-12 faint mono">{r.verification_code}</div></div> : <Badge>Not issued</Badge> },
              { key: "act", header: "", className: "right", render: (r) => (
                <div className="row gap-6" style={{ justifyContent: "flex-end" }}>
                  {r.marksheet_id && <button className="btn btn-sm btn-ghost" onClick={() => api.download(`/api/results/marksheets/${r.marksheet_id}/pdf`, `marksheet-${r.verification_code}.pdf`).catch((e) => toast.error(e.message))}><FiDownload /> PDF</button>}
                  <button className="btn btn-sm btn-soft" disabled={busy === r.student_id} onClick={() => gen(r.student_id)}>{r.marksheet_id ? "Re-issue" : "Generate"}</button>
                </div>) },
            ]} />
        )}</Async>
      )}
    </Card>
  );
}

export default function Results() {
  const [tab, setTab] = useState("enter");
  const all = useApi(() => api.get("/api/results").then((r) => r.results || []));
  const rows = all.data || [];
  const flow = rows.filter((r) => r.status !== "Published");
  const pub = rows.filter((r) => r.status === "Published");
  return (
    <div className="page">
      <PageHeader eyebrow="Students" title="Results" subtitle="Enter marks, send them for HOD approval, publish and issue verifiable marksheets." />
      <div className="grid grid-3 mb-16">
        <Stat icon={<FiFileText />} label="Drafts" value={rows.filter((r) => r.status === "Draft").length} />
        <Stat icon={<FiSend />} tone="green" label="Awaiting HOD" value={rows.filter((r) => r.status === "Submitted").length} />
        <Stat icon={<FiCheckCircle />} tone="pink" label="Approved, to publish" value={rows.filter((r) => r.status === "Approved").length} />
      </div>
      <div className="tabs">{TABS.map(([k, l]) => <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === "enter" && <EnterMarks onSaved={all.reload} />}
      {tab === "flow" && <Async state={all}>{() => <Workflow rows={flow} reload={all.reload} />}</Async>}
      {tab === "pub" && <Async state={all}>{() => <Published rows={pub} />}</Async>}
      {tab === "ms" && <Marksheets />}
    </div>
  );
}
