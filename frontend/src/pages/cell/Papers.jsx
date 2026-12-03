import { useState } from "react";
import { FiCalendar, FiCheckCircle, FiDownload, FiEye, FiFileText, FiShield } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Field, Hash, Modal, PageHeader, useApi, useToast, fmtDate } from "../../ui";
import "./cell.css";

function PaperHash({ id }) {
  const s = useApi(() => api.get(`/api/papers/${id}/detail`), [id]);
  const p = s.data?.paper;
  if (s.loading) return <div className="skeleton" style={{ height: 16, width: 120 }} />;
  return <Hash value={p?.paper_hash} />;
}

function Verify({ id }) {
  const toast = useToast();
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setR(await api.get(`/api/papers/${id}/verify`)); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  if (!r) return <button className="btn btn-sm btn-soft" disabled={busy} onClick={run}><FiShield /> {busy ? "Checking..." : "Verify"}</button>;
  return <Badge tone={r.verified ? "success" : "danger"}>{r.verified ? "Signature valid" : "Check failed"}</Badge>;
}

export default function Papers() {
  const toast = useToast();
  const state = useApi(() => api.get("/api/papers/approved"));
  const rooms = useApi(() => api.get("/api/exams/rooms"));
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ exam_date: "", start_time: "", end_time: "", room: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const file = (p) => `${p.course_code}-${p.exam_type}.pdf`;
  const download = (p) => api.download(`/api/papers/${p.paper_id}/download`, file(p)).catch((e) => toast.error(e.message));
  const preview = async (p) => {
    try { window.open(await api.blobUrl(`/api/papers/${p.paper_id}/download`), "_blank"); } catch (e) { toast.error(e.message); }
  };
  const schedule = async () => {
    setBusy(true);
    try {
      const t = (x) => (x.length === 5 ? `${x}:00` : x);
      await api.post("/api/exams/schedule", { paper_id: sel.paper_id, exam_date: f.exam_date, start_time: t(f.start_time), end_time: t(f.end_time), room: f.room });
      toast.success("Exam scheduled");
      setSel(null); setF({ exam_date: "", start_time: "", end_time: "", room: "" });
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const ok = f.exam_date && f.start_time && f.end_time && f.room;

  return (
    <div className="page">
      <PageHeader eyebrow="Examinations" title="Approved Papers" subtitle="Papers vetted and approved by Heads of Department, ready to be scheduled." />
      <Card pad={false}>
        <Async state={state}>
          {(d) => <DataTable rows={d.papers} empty={<Empty icon={<FiFileText />} title="No approved papers">Papers appear here once a HOD approves them.</Empty>}
            columns={[
              { key: "course", header: "Course", render: (p) => <div><b>{p.course_code}</b><div className="muted fs-13">{p.course_name}</div></div> },
              { key: "exam_type", header: "Type", render: (p) => <Badge tone="info">{p.exam_type}</Badge> },
              { key: "total_marks", header: "Marks" },
              { key: "hash", header: "Paper hash", render: (p) => <PaperHash id={p.paper_id} /> },
              { key: "sig", header: "Signature", render: (p) => <Verify id={p.paper_id} /> },
              { key: "submitted_at", header: "Submitted", render: (p) => fmtDate(p.submitted_at) },
              { key: "act", header: "", render: (p) => (
                <div className="row">
                  <button className="icon-btn" title="Preview PDF" onClick={() => preview(p)}><FiEye /></button>
                  <button className="icon-btn" title="Download PDF" onClick={() => download(p)}><FiDownload /></button>
                  <button className="btn btn-sm btn-primary" onClick={() => setSel(p)}><FiCalendar /> Schedule exam</button>
                </div>) },
            ]} />}
        </Async>
      </Card>
      {sel && (
        <Modal title="Schedule exam" onClose={() => setSel(null)} footer={<>
          <button className="btn btn-ghost" onClick={() => setSel(null)}>Cancel</button>
          <button className="btn btn-primary" disabled={!ok || busy} onClick={schedule}><FiCheckCircle /> {busy ? "Scheduling..." : "Schedule"}</button></>}>
          <div className="alert alert-info" style={{ marginBottom: 14 }}><FiFileText size={18} /><div><b>{sel.course_code} - {sel.course_name}</b><div>{sel.exam_type}, {sel.total_marks} marks</div></div></div>
          <div className="form-grid">
            <Field label="Exam date"><input className="input" type="date" value={f.exam_date} onChange={set("exam_date")} /></Field>
            <Field label="Room">
              <select className="select" value={f.room} onChange={set("room")}>
                <option value="">Select a room</option>
                {(rooms.data?.rooms || []).filter((r) => r.status === "Available").map((r) => <option key={r.room_id} value={r.room_name}>{r.room_name} ({r.building}, {r.capacity} seats)</option>)}
              </select>
            </Field>
            <Field label="Start time"><input className="input" type="time" value={f.start_time} onChange={set("start_time")} /></Field>
            <Field label="End time"><input className="input" type="time" value={f.end_time} onChange={set("end_time")} /></Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
