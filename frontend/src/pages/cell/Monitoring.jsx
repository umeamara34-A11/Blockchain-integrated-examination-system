import { useState } from "react";
import { FiActivity, FiCheckCircle, FiShield } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Modal, PageHeader, Stat, useApi, useToast, fmtDate, fmtTime } from "../../ui";
import { progressTone } from "./util";
import "./cell.css";

function VerifyRec({ id }) {
  const toast = useToast();
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setR(await api.get(`/api/invigilator/attendance/${id}/verify`)); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  if (!r) return <button className="btn btn-sm btn-soft" disabled={busy} onClick={run}><FiShield /> {busy ? "..." : "Verify"}</button>;
  return <Badge tone={r.verified ? "success" : "danger"}>{r.verified ? "On ledger" : "Tampered"}</Badge>;
}

function Report({ id, onClose }) {
  const s = useApi(() => api.get(`/api/invigilator/schedules/${id}/report`), [id]);
  return (
    <Modal size="lg" title="Attendance report" onClose={onClose}>
      <Async state={s}>
        {(d) => (
          <div className="col">
            <div className="muted fs-13">{d.exam.course_code} - {d.exam.course_name} - {fmtDate(d.exam.exam_date)} - {d.exam.room || "No room"}</div>
            <div className="grid grid-4">
              <Stat icon={<FiActivity />} label="Registered" value={d.summary.registered} />
              <Stat icon={<FiCheckCircle />} label="Present" value={d.summary.present} tone="green" />
              <Stat icon={<FiActivity />} label="Absent" value={d.summary.absent} tone="pink" />
              <Stat icon={<FiActivity />} label="Not marked" value={d.summary.not_marked} tone="amber" />
            </div>
            <div className="card" style={{ boxShadow: "none" }}>
              <DataTable rows={d.students} empty={<Empty title="No registered students" />}
                columns={[
                  { key: "roll_number", header: "Roll no." },
                  { key: "full_name", header: "Student" },
                  { key: "attendance", header: "Attendance", render: (r) => r.attendance ? <Badge>{r.attendance}</Badge> : <Badge tone="neutral">Not marked</Badge> },
                  { key: "marked_at", header: "Marked at" },
                  { key: "v", header: "Ledger check", render: (r) => r.attendance_id ? <VerifyRec id={r.attendance_id} /> : <span className="faint">-</span> },
                ]} />
            </div>
          </div>
        )}
      </Async>
    </Modal>
  );
}

export default function Monitoring() {
  const state = useApi(() => api.get("/api/exams/overview"));
  const [sel, setSel] = useState(null);
  return (
    <div className="page">
      <PageHeader eyebrow="Examinations" title="Exam Monitoring" subtitle="Live attendance for every scheduled exam, verified against the blockchain ledger." />
      <Card pad={false}>
        <Async state={state}>
          {(d) => <DataTable rows={d.exams} onRowClick={(r) => setSel(r.schedule_id)}
            empty={<Empty icon={<FiActivity />} title="Nothing to monitor yet">Scheduled exams will appear here.</Empty>}
            columns={[
              { key: "course", header: "Exam", render: (e) => <div><b>{e.course_code}</b><div className="muted fs-13">{e.course_name} - {e.exam_type}</div></div> },
              { key: "exam_date", header: "When", render: (e) => `${fmtDate(e.exam_date)}, ${fmtTime(e.start_time)}` },
              { key: "room", header: "Room" },
              { key: "att", header: "Present", render: (e) => {
                const pct = e.registered ? Math.round((e.present / e.registered) * 100) : 0;
                return <div style={{ minWidth: 120 }}><div className="fs-13 fw-600">{e.present} / {e.registered}</div><div className="cell-bar"><i style={{ width: `${pct}%`, background: "var(--success)" }} /></div></div>;
              } },
              { key: "progress", header: "Status", render: (e) => <Badge tone={progressTone(e.progress)}>{e.progress === "Completed" ? "Closed" : e.progress === "In progress" ? "Open" : "Upcoming"}</Badge> },
            ]} />}
        </Async>
      </Card>
      {sel && <Report id={sel} onClose={() => setSel(null)} />}
    </div>
  );
}
