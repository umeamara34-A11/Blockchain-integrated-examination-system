import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiCalendar, FiCamera, FiCheckCircle, FiClock, FiMapPin, FiShield, FiUsers, FiXCircle, FiLock, FiCrosshair } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Field, Modal, PageHeader, Stat, fmtDate, fmtTime, useApi, useToast } from "../../ui";
import "./invigilator.css";

const now = () => Date.now();
const endMs = (d) => new Date(`${d.exam_date}T${String(d.end_time).slice(0, 8)}`).getTime();
const startMs = (d) => new Date(`${d.exam_date}T${String(d.start_time).slice(0, 8)}`).getTime();
const dayParts = (s) => { const d = new Date(`${s}T00:00`); return { day: d.getDate(), mon: d.toLocaleString("en-GB", { month: "short" }) }; };
const phase = (d) => { const n = now(); return n > endMs(d) ? "Ended" : n >= startMs(d) ? "In progress" : "Upcoming"; };

/* List of duties. `base` = route prefix of the opened console, e.g. "/faculty/duties". */
export function DutiesList({ base, eyebrow }) {
  const nav = useNavigate();
  const st = useApi(() => api.get("/api/invigilator/duties"));
  const duties = st.data?.duties || [];
  const upcoming = duties.filter((d) => endMs(d) >= now()).length;
  return (
    <div className="page">
      <PageHeader eyebrow={eyebrow} title="Invigilation duties" subtitle="Exams you are assigned to supervise. Open one to take attendance." />
      <div className="grid grid-3 mb-16">
        <Stat icon={<FiShield />} label="Total duties" value={duties.length} />
        <Stat icon={<FiClock />} tone="amber" label="Upcoming / live" value={upcoming} />
        <Stat icon={<FiCheckCircle />} tone="green" label="Completed" value={duties.length - upcoming} />
      </div>
      <Async state={st}>
        {() => duties.length === 0 ? (
          <div className="card"><Empty icon={<FiShield />} title="No duties assigned">The Exam Cell has not assigned you to any exam yet.</Empty></div>
        ) : (
          <div className="col">
            {duties.map((d) => {
              const p = phase(d);
              return (
                <div key={d.schedule_id} className="card hover duty-card" onClick={() => nav(`${base}/${d.schedule_id}`)}>
                  <div className="duty-date"><b>{dayParts(d.exam_date).day}</b><span>{dayParts(d.exam_date).mon}</span></div>
                  <div className="grow">
                    <div className="row wrap"><b className="fs-18">{d.course_code} · {d.course_name}</b><Badge tone="brand">{d.exam_type}</Badge></div>
                    <div className="meta-row">
                      <span><FiClock /> {fmtTime(d.start_time)} – {fmtTime(d.end_time)}</span>
                      <span><FiMapPin /> {d.room || "Room TBA"}</span>
                      <span><FiUsers /> {d.present}/{d.registered} present</span>
                    </div>
                  </div>
                  <Badge tone={p === "Ended" ? "neutral" : p === "In progress" ? "success" : "warn"}>{p}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </Async>
    </div>
  );
}

/* Camera scanner using BarcodeDetector (only rendered when supported). */
function CameraScanner({ onCode }) {
  const video = useRef(null);
  const [err, setErr] = useState("");
  const cb = useRef(onCode);
  useEffect(() => { cb.current = onCode; });
  useEffect(() => {
    let stream, timer, stopped = false, busy = false;
    (async () => {
      try {
        const det = new window.BarcodeDetector({ formats: ["qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
        video.current.srcObject = stream; await video.current.play();
        timer = setInterval(async () => {
          if (busy || !video.current) return;
          busy = true;
          try { const codes = await det.detect(video.current); if (codes[0]) await cb.current(codes[0].rawValue); } catch { /* ignore frame errors */ }
          setTimeout(() => { busy = false; }, 1500);
        }, 500);
      } catch { setErr("Camera unavailable or permission denied. Use the text field instead."); }
    })();
    return () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);
  return err ? <div className="alert alert-warn">{err}</div> : <video ref={video} className="scan-video" muted playsInline />;
}

function ReportModal({ scheduleId, onClose }) {
  const toast = useToast();
  const st = useApi(() => api.get(`/api/invigilator/schedules/${scheduleId}/report`), [scheduleId]);
  const [checks, setChecks] = useState({});
  const verify = async (id) => {
    setChecks((c) => ({ ...c, [id]: "loading" }));
    try { const r = await api.get(`/api/invigilator/attendance/${id}/verify`); setChecks((c) => ({ ...c, [id]: r.verified ? "ok" : "bad" })); }
    catch (e) { toast.error(e.message); setChecks((c) => ({ ...c, [id]: undefined })); }
  };
  return (
    <Modal title="Attendance report" size="lg" onClose={onClose} footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}>
      <Async state={st}>
        {(d) => (
          <>
            <div className="row wrap mb-16">
              <Badge tone="success">{d.summary.present} present</Badge><Badge tone="danger">{d.summary.absent} absent</Badge>
              <Badge tone="warn">{d.summary.not_marked} not marked</Badge><span className="faint fs-13">of {d.summary.registered} registered</span>
            </div>
            <DataTable rows={d.students} columns={[
              { key: "roll_number", header: "Roll no.", render: (r) => <span className="mono">{r.roll_number}</span> },
              { key: "full_name", header: "Student", render: (r) => <div><b>{r.full_name}</b><div className="faint fs-12">{r.registration_no}</div></div> },
              { key: "attendance", header: "Status", render: (r) => r.attendance ? <Badge>{r.attendance}</Badge> : <Badge tone="warn">Not marked</Badge> },
              { key: "marked_at", header: "Marked at", render: (r) => r.marked_at || "—" },
              { key: "v", header: "Ledger", render: (r) => !r.attendance_id ? "—" : checks[r.attendance_id] === "ok" ? <Badge tone="success">Verified</Badge>
                : checks[r.attendance_id] === "bad" ? <Badge tone="danger">Tampered</Badge>
                : <button className="btn btn-sm btn-ghost" disabled={checks[r.attendance_id] === "loading"} onClick={() => verify(r.attendance_id)}><FiShield /> Verify</button> },
            ]} />
          </>
        )}
      </Async>
    </Modal>
  );
}

/* The exam console. Route must contain :scheduleId. `back` = path of the duties list. */
export function ExamConsole({ back }) {
  const { scheduleId } = useParams();
  const toast = useToast();
  const duties = useApi(() => api.get("/api/invigilator/duties"), []);
  const students = useApi(() => api.get(`/api/invigilator/schedules/${scheduleId}/students`), [scheduleId]);
  const [token, setToken] = useState("");
  const [last, setLast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cam, setCam] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState(false);
  const [q, setQ] = useState("");
  const reload = students.reload;
  const exam = (duties.data?.duties || []).find((d) => String(d.schedule_id) === String(scheduleId));
  const list = students.data?.students || [];
  const present = list.filter((s) => s.attendance === "Present").length;
  const absent = list.filter((s) => s.attendance === "Absent").length;
  const pending = list.length - present - absent;
  const closed = list.length > 0 && pending === 0;
  const ended = exam ? now() > endMs(exam) : false;
  const canScan = typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices;

  const scan = useCallback(async (value) => {
    const qr = String(value || "").trim();
    if (!qr) return;
    setBusy(true);
    try {
      const r = await api.post("/api/invigilator/attendance/scan", { schedule_id: Number(scheduleId), qr_token: qr });
      setLast({ ok: true, text: `${r.student} (${r.roll_number}) marked present` });
      toast.success(`${r.student} marked present`); setToken(""); reload();
    } catch (e) { setLast({ ok: false, text: e.message }); toast.error(e.message); }
    finally { setBusy(false); }
  }, [scheduleId, toast, reload]);

  const close = async () => {
    try { const r = await api.post(`/api/invigilator/schedules/${scheduleId}/close`); toast.success(`${r.message}. ${r.marked_absent} marked absent.`); setConfirm(false); reload(); }
    catch (e) { toast.error(e.message); setConfirm(false); }
  };

  const shown = list.filter((s) => !q || `${s.full_name} ${s.roll_number} ${s.registration_no}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="page">
      <PageHeader eyebrow={<Link to={back} className="row gap-6"><FiArrowLeft /> Duties</Link>}
        title={exam ? `${exam.course_code} · ${exam.course_name}` : "Exam console"}
        subtitle={exam ? `${exam.exam_type} exam` : "Attendance for this exam"}>
        <button className="btn btn-ghost" onClick={() => setReport(true)}><FiShield /> Attendance report</button>
        <button className="btn btn-primary" disabled={closed || !ended} onClick={() => setConfirm(true)} title={ended ? "" : "Available after the exam ends"}><FiLock /> {closed ? "Exam closed" : "Close exam"}</button>
      </PageHeader>
      {exam && <div className="meta-row mb-16">
        <span><FiCalendar /> {fmtDate(exam.exam_date)}</span><span><FiClock /> {fmtTime(exam.start_time)} – {fmtTime(exam.end_time)}</span>
        <span><FiMapPin /> {exam.room || "Room TBA"}</span><Badge tone={ended ? "neutral" : "success"}>{phase(exam)}</Badge>
      </div>}
      <div className="grid grid-4 mb-16">
        <Stat icon={<FiUsers />} label="Registered" value={list.length} />
        <Stat icon={<FiCheckCircle />} tone="green" label="Present" value={present} />
        <Stat icon={<FiXCircle />} tone="pink" label="Absent" value={absent} />
        <Stat icon={<FiClock />} tone="amber" label="Not yet marked" value={pending} />
      </div>
      <div className="console-grid">
        <Card title="Students" pad={false} actions={<input className="input" style={{ width: 200 }} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />}>
          <Async state={students}>
            {() => <DataTable rows={shown} empty={<Empty icon={<FiUsers />} title="No registered students">Students appear here once they register for the exam.</Empty>} columns={[
              { key: "roll_number", header: "Roll no.", render: (r) => <span className="mono">{r.roll_number}</span> },
              { key: "full_name", header: "Student", render: (r) => <div><b>{r.full_name}</b><div className="faint fs-12">{r.registration_no}</div></div> },
              { key: "attendance", header: "Attendance", render: (r) => r.attendance ? <Badge>{r.attendance}</Badge> : <Badge tone="warn">Pending</Badge> },
              { key: "marked_at", header: "Marked at", render: (r) => r.marked_at || "—" },
            ]} />}
          </Async>
        </Card>
        <Card title="Scan QR code">
          <div className="col">
            <p className="muted fs-13">Scan the student's roll-slip QR or paste its token. Attendance opens 30 minutes before the start.</p>
            <Field label="QR token">
              <input className="input scan-input" value={token} placeholder="Paste or type QR token" onChange={(e) => setToken(e.target.value)} onKeyDown={(e) => e.key === "Enter" && scan(token)} />
            </Field>
            <button className="btn btn-primary" disabled={busy || !token.trim()} onClick={() => scan(token)}><FiCrosshair /> Mark present</button>
            {canScan && (cam ? <>
              <CameraScanner onCode={scan} />
              <button className="btn btn-ghost btn-sm" onClick={() => setCam(false)}>Stop camera</button>
            </> : <button className="btn btn-soft" onClick={() => setCam(true)}><FiCamera /> Use camera</button>)}
            {!canScan && <div className="faint fs-12">Camera scanning is not supported by this browser. Use the text field.</div>}
            {last && <div className={`scan-result ${last.ok ? "ok" : "bad"}`}>{last.text}</div>}
            <div><div className="row-between fs-12 faint"><span>Attendance progress</span><span>{present}/{list.length}</span></div>
              <div className="meter mt-8"><i style={{ width: `${list.length ? (present / list.length) * 100 : 0}%` }} /></div></div>
          </div>
        </Card>
      </div>
      {confirm && <Modal title="Close this exam?" onClose={() => setConfirm(false)} footer={<><button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn btn-primary" onClick={close}>Close exam</button></>}>
        <p>All {pending} student(s) not yet scanned will be marked <b>Absent</b>. Each record is hashed and written to the ledger. This cannot be undone.</p>
      </Modal>}
      {report && <ReportModal scheduleId={scheduleId} onClose={() => setReport(false)} />}
    </div>
  );
}
