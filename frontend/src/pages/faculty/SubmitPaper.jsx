import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiAlertCircle, FiCheckCircle, FiFileText, FiLock, FiPlus, FiTrash2, FiUploadCloud, FiXCircle } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, Empty, Field, PageHeader, useApi, useToast } from "../../ui";

const BLOOM = ["C1", "C2", "C3", "C4", "C5", "C6", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "A1", "A2", "A3", "A4", "A5"];
const BLOOM_RE = /^(C[1-6]|P[1-7]|A[1-5])$/;
const FIXED = { Mid: 25, Final: 50 };
const newQ = () => ({ text: "", marks: "", bloom: "C2", clos: [] });

// Mirrors backend/utils/paperValidator.js
function validate({ questions, clos, total, duration }) {
  const qErr = questions.map(() => []);
  const global = [];
  const covered = new Set();
  const seen = new Set();
  let sum = 0;
  if (questions.length === 0) global.push("Add at least one question");
  if (questions.length > 30) global.push("A paper can have at most 30 questions");
  questions.forEach((q, i) => {
    const text = q.text.replace(/\s+/g, " ").trim();
    if (text.length < 15) qErr[i].push("Question is too short or vague (min 15 characters)");
    else if (text.length > 1000) qErr[i].push("Question is longer than 1000 characters");
    if (text && seen.has(text.toLowerCase())) qErr[i].push("Duplicate question");
    seen.add(text.toLowerCase());
    const m = Number(q.marks);
    if (!Number.isInteger(m) || m <= 0 || m > 100) qErr[i].push("Marks must be a whole number from 1 to 100");
    else sum += m;
    if (q.bloom && !BLOOM_RE.test(q.bloom)) qErr[i].push("Invalid Bloom level");
    if (q.clos.length === 0) qErr[i].push("Select at least one CLO");
    q.clos.forEach((c) => covered.add(c));
  });
  const uncovered = clos.filter((c) => !covered.has(c.clo_code));
  if (Number(total) > 0 && sum !== Number(total)) global.push(`Question marks add up to ${sum}, but total marks is ${total}`);
  if (!Number(total) || Number(total) <= 0) global.push("Total marks must be greater than 0");
  if (!Number(duration) || Number(duration) <= 0) global.push("Exam duration is missing");
  else if (Number(duration) > 300) global.push("Exam duration cannot be more than 300 minutes");
  if (questions.length > 0 && uncovered.length) global.push(`${uncovered.length} CLO(s) not assessed: ${uncovered.map((c) => c.clo_code).join(", ")}`);
  return { qErr, global, sum, uncovered, covered };
}

export default function SubmitPaper() {
  const nav = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const assigns = useApi(() => api.get("/api/assignments/mine"));
  const sems = useApi(() => api.get("/api/lookup/semesters"));
  const [courseId, setCourseId] = useState("");
  const [semId, setSemId] = useState("");
  const [examType, setExamType] = useState("Mid");
  const [total, setTotal] = useState(25);
  const [duration, setDuration] = useState(60);
  const [questions, setQuestions] = useState([newQ()]);
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const cloState = useApi(() => (courseId ? api.get(`/api/curriculum/courses/${courseId}`) : Promise.resolve(null)), [courseId]);

  const list = assigns.data?.data || [];
  const courses = [...new Map(list.map((a) => [a.course_id, a])).values()];
  const semIds = new Set(list.filter((a) => String(a.course_id) === String(courseId)).map((a) => a.semester_id));
  const semOptions = (sems.data?.data || []).filter((s) => semIds.has(s.semester_id));
  const course = courses.find((c) => String(c.course_id) === String(courseId));
  const clos = useMemo(() => cloState.data?.clos || [], [cloState.data]);
  const v = useMemo(() => validate({ questions, clos, total, duration }), [questions, clos, total, duration]);
  const pct = clos.length ? Math.round(((clos.length - v.uncovered.length) / clos.length) * 100) : 0;
  const allErrors = [...v.global, ...v.qErr.flatMap((e, i) => e.map((m) => `Q${i + 1}: ${m}`))];
  const ready = course && semId && clos.length > 0 && file && allErrors.length === 0;

  const pickCourse = (id) => {
    setCourseId(id); setServerErrors([]);
    const ids = new Set(list.filter((a) => String(a.course_id) === String(id)).map((a) => a.semester_id));
    const opts = (sems.data?.data || []).filter((s) => ids.has(s.semester_id));
    setSemId(opts[0] ? String(opts[0].semester_id) : "");
    setQuestions((qs) => qs.map((q) => ({ ...q, clos: [] })));
  };
  const pickType = (t) => {
    setExamType(t);
    if (FIXED[t]) setTotal(FIXED[t]);
    setDuration(t === "Final" ? 120 : t === "Mid" ? 60 : 30);
  };
  const upd = (i, patch) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const toggle = (i, code) => upd(i, { clos: questions[i].clos.includes(code) ? questions[i].clos.filter((c) => c !== code) : [...questions[i].clos, code] });
  const setPdf = (f) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) { toast.error("Only PDF files are accepted"); return; }
    setFile(f);
  };

  const submit = async () => {
    setBusy(true); setServerErrors([]);
    const fd = new FormData();
    fd.append("course_id", course.course_id);
    fd.append("course_code", course.course_code);
    fd.append("course_name", course.course_name);
    fd.append("semester_id", semId);
    fd.append("exam_type", examType);
    fd.append("total_marks", total);
    fd.append("duration_min", duration);
    fd.append("questions", JSON.stringify(questions.map((q, i) => ({ no: i + 1, text: q.text.trim(), marks: Number(q.marks), bloom: q.bloom, clos: q.clos }))));
    fd.append("paper", file);
    try {
      const r = await api.upload("/api/papers/submit", fd);
      toast.success(r.message);
      nav(`/faculty/papers/${r.paper_id}`);
    } catch (e) {
      setServerErrors(e.data?.errors?.length ? e.data.errors : [e.message]);
      toast.error(e.data?.message || e.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <PageHeader eyebrow="Academic" title="Submit examination paper" subtitle="Map every question to CLOs. The paper is validated live and again by the server." />
      {serverErrors.length > 0 && (
        <div className="alert alert-danger mb-16"><FiAlertCircle size={20} /><div><b>The server rejected this paper</b>
          <ul style={{ paddingLeft: 18, marginTop: 6 }}>{serverErrors.map((e, i) => <li key={i}>{e}</li>)}</ul></div></div>
      )}
      <Async state={assigns}>
        {() => courses.length === 0 ? (
          <div className="card"><Empty title="No courses assigned">You can only submit papers for courses assigned to you.</Empty></div>
        ) : (
          <div className="submit-grid">
            <div className="col gap-16">
              <Card title="1 · Paper details">
                <div className="form-grid">
                  <Field label="Course"><select className="select" value={courseId} onChange={(e) => pickCourse(e.target.value)}>
                    <option value="">Select course…</option>
                    {courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_code} · {c.course_name}</option>)}</select></Field>
                  <Field label="Semester" hint={courseId && semOptions.length === 0 ? "Course not assigned in any listed semester" : undefined}>
                    <select className="select" value={semId} onChange={(e) => setSemId(e.target.value)} disabled={!courseId}>
                      <option value="">Select semester…</option>
                      {semOptions.map((s) => <option key={s.semester_id} value={s.semester_id}>{s.semester_name}</option>)}</select></Field>
                  <Field label="Exam type" hint="Mid = 25 marks, Final = 50 marks">
                    <select className="select" value={examType} onChange={(e) => pickType(e.target.value)}>
                      {["Mid", "Final", "Quiz", "Assignment"].map((t) => <option key={t}>{t}</option>)}</select></Field>
                  <div className="form-grid">
                    <Field label="Total marks"><input className="input" type="number" min="1" value={total} disabled={!!FIXED[examType]} onChange={(e) => setTotal(e.target.value)} /></Field>
                    <Field label="Duration (min)"><input className="input" type="number" min="1" max="300" value={duration} onChange={(e) => setDuration(e.target.value)} /></Field>
                  </div>
                </div>
              </Card>
              <Card title={`2 · Questions (${questions.length})`} actions={<button className="btn btn-sm btn-soft" disabled={questions.length >= 30} onClick={() => setQuestions([...questions, newQ()])}><FiPlus /> Add question</button>}>
                {!courseId ? <Empty title="Select a course first">CLO chips load from the course you pick.</Empty> : (
                  <div className="col">
                    {questions.map((q, i) => (
                      <div key={i} className={`q-card ${v.qErr[i].length && (q.text || q.marks) ? "bad" : ""}`}>
                        <div className="q-head"><span className="q-no">Q{i + 1}</span><div className="grow" />
                          <button className="btn btn-sm btn-danger" disabled={questions.length === 1} onClick={() => setQuestions(questions.filter((_, j) => j !== i))} aria-label="Remove question"><FiTrash2 /></button></div>
                        <Field><textarea className="textarea" placeholder="Question text (min 15 characters)" value={q.text} onChange={(e) => upd(i, { text: e.target.value })} /></Field>
                        <div className="form-grid mt-8">
                          <Field label="Marks"><input className="input" type="number" min="1" value={q.marks} onChange={(e) => upd(i, { marks: e.target.value })} /></Field>
                          <Field label="Bloom level"><select className="select" value={q.bloom} onChange={(e) => upd(i, { bloom: e.target.value })}>{BLOOM.map((b) => <option key={b}>{b}</option>)}</select></Field>
                        </div>
                        <div className="mt-8"><div className="fs-13 fw-600 mb-16" style={{ marginBottom: 6 }}>Mapped CLOs</div>
                          <div className="chips">{clos.map((c) => (
                            <button type="button" key={c.clo_id} title={c.clo_description} className={`chip ${q.clos.includes(c.clo_code) ? "on" : ""}`} onClick={() => toggle(i, c.clo_code)}>{c.clo_code}</button>))}
                            {cloState.loading && <span className="faint fs-13">Loading CLOs…</span>}</div></div>
                        {(q.text || q.marks || q.clos.length > 0) && v.qErr[i].length > 0 && <div className="fs-12 mt-8" style={{ color: "var(--danger)" }}>{v.qErr[i].join(" · ")}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              <Card title="3 · Paper PDF">
                <div className={`drop ${drag ? "on" : ""}`} onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); setPdf(e.dataTransfer.files[0]); }}>
                  <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={(e) => setPdf(e.target.files[0])} />
                  {file ? <div className="col" style={{ alignItems: "center", gap: 4 }}><FiFileText size={30} color="var(--brand)" /><b>{file.name}</b><span className="faint fs-12">{(file.size / 1024).toFixed(0)} KB · click to replace</span></div>
                    : <div className="col" style={{ alignItems: "center", gap: 4 }}><FiUploadCloud size={30} color="var(--brand)" /><b>Drop the paper PDF here or click to browse</b><span className="faint fs-12">PDF only</span></div>}
                </div>
                <div className="alert alert-info mt-16"><FiLock size={18} /><div>On submission the PDF is fingerprinted with <b>SHA-256</b>, encrypted at rest, and signed with your <b>RSA</b> key. The fingerprint is recorded on the ledger so any later change is detectable.</div></div>
              </Card>
            </div>
            <div className="sticky-side col gap-16">
              <Card title="Live validation">
                <div className="row-between fs-13"><b>Marks</b><span className={v.sum === Number(total) ? "" : "faint"}><b>{v.sum}</b> / {total || 0}</span></div>
                <div className={`cov-bar mt-8 ${v.sum === Number(total) ? "full" : ""}`}><i style={{ width: `${Number(total) ? Math.min(100, (v.sum / total) * 100) : 0}%` }} /></div>
                <div className="row-between fs-13 mt-16"><b>CLO coverage</b><span>{clos.length - v.uncovered.length} / {clos.length}</span></div>
                <div className={`cov-bar mt-8 ${pct === 100 ? "full" : ""}`}><i style={{ width: `${pct}%` }} /></div>
                {v.uncovered.length > 0 && clos.length > 0 && <div className="mt-8 fs-12"><span className="faint">Uncovered: </span>{v.uncovered.map((c) => <Badge key={c.clo_id} tone="warn">{c.clo_code}</Badge>)}</div>}
                <ul className="vlist mt-16">
                  {allErrors.length === 0 && course && <li className="ok"><FiCheckCircle /> All checks pass</li>}
                  {!course && <li className="no"><FiXCircle /> Select a course</li>}
                  {course && !semId && <li className="no"><FiXCircle /> Select a semester</li>}
                  {allErrors.slice(0, 8).map((e, i) => <li key={i} className="no"><FiXCircle style={{ flex: "none", marginTop: 3 }} /> {e}</li>)}
                  {allErrors.length > 8 && <li className="faint">+ {allErrors.length - 8} more</li>}
                  {!file && <li className="no"><FiXCircle /> Attach the PDF</li>}
                </ul>
                <button className="btn btn-primary btn-block mt-16" disabled={!ready || busy} onClick={submit}>{busy ? <span className="spinner" /> : <FiUploadCloud />} Submit paper</button>
              </Card>
            </div>
          </div>
        )}
      </Async>
    </div>
  );
}
