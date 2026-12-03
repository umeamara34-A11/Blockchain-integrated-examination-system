import { useState } from "react";
import { FiCalendar, FiFileText } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, Empty, Modal, PageHeader, useApi, useToast } from "../../ui";
import ExamRow from "./ExamRow";
import RollSlip from "./RollSlip";

export default function Exams() {
  const toast = useToast();
  const [tab, setTab] = useState("exams");
  const exams = useApi(() => api.get("/api/students/my-exams"));
  const regs = useApi(() => api.get("/api/students/exam-registrations"));
  const [slip, setSlip] = useState(null);
  const [cancel, setCancel] = useState(null);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const refresh = () => { exams.reload(); regs.reload(); };

  const register = async (e) => {
    setBusy(e.schedule_id); setMsg(null);
    try { const r = await api.post("/api/students/exam-registrations", { schedule_id: e.schedule_id }); toast.success(`${r.message}. Roll no. ${r.roll_number}`); refresh(); }
    catch (err) { setMsg({ id: e.schedule_id, text: err.message }); toast.error(err.message); } finally { setBusy(null); }
  };
  const doCancel = async () => {
    try { const r = await api.patch(`/api/students/exam-registrations/${cancel.registration_id}/cancel`); toast.success(r.message); refresh(); }
    catch (err) { toast.error(err.message); } finally { setCancel(null); }
  };
  const slipBtn = (id) => <button className="btn btn-sm btn-soft" onClick={() => setSlip(id)}><FiFileText /> Roll slip</button>;

  return (
    <div className="page">
      <PageHeader eyebrow="Academics" title="Exams & roll slips" subtitle="Register for scheduled exams and get your QR roll slip." />
      <div className="tabs">
        <button className={`tab ${tab === "exams" ? "on" : ""}`} onClick={() => setTab("exams")}>Scheduled exams</button>
        <button className={`tab ${tab === "regs" ? "on" : ""}`} onClick={() => setTab("regs")}>My registrations</button>
      </div>
      <Card pad={false}>
        {tab === "exams" ? (
          <Async state={exams}>
            {(d) => d.exams.length === 0 ? <Empty icon={<FiCalendar />} title="No exams scheduled">Exams for your enrolled courses appear here once scheduled.</Empty>
              : d.exams.map((e) => (
                <div key={e.schedule_id}>
                  <ExamRow e={e} right={e.registration_status === "Registered" ? <><Badge tone="success">Registered</Badge>{slipBtn(e.registration_id)}</>
                    : <button className="btn btn-sm btn-primary" disabled={busy === e.schedule_id} onClick={() => register(e)}>{e.registration_status === "Cancelled" ? "Register again" : "Register"}</button>} />
                  {msg?.id === e.schedule_id && <div style={{ padding: "0 20px 14px" }}><div className="alert alert-danger">{msg.text}</div></div>}
                </div>
              ))}
          </Async>
        ) : (
          <Async state={regs}>
            {(d) => d.registrations.length === 0 ? <Empty icon={<FiFileText />} title="No registrations">Register for an exam to receive a roll number.</Empty>
              : d.registrations.map((r) => <ExamRow key={r.registration_id} e={r} right={<>
                <Badge>{r.status}</Badge>
                {r.status === "Registered" && <>{slipBtn(r.registration_id)}<button className="btn btn-sm btn-danger" onClick={() => setCancel(r)}>Cancel</button></>}</>} />)}
          </Async>
        )}
      </Card>
      {slip && <RollSlip registrationId={slip} onClose={() => setSlip(null)} />}
      {cancel && <Modal title="Cancel registration?" onClose={() => setCancel(null)} footer={<><button className="btn btn-ghost" onClick={() => setCancel(null)}>Keep</button><button className="btn btn-danger" onClick={doCancel}>Cancel registration</button></>}>
        <p>Cancel your registration for <b>{cancel.course_code}</b> ({cancel.roll_number})? Your roll slip will stop working. You can register again before the exam starts.</p>
      </Modal>}
    </div>
  );
}
