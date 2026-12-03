import { useState } from "react";
import { FiBell, FiCalendar, FiHome, FiTrash2, FiUserPlus, FiUsers } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Field, Modal, PageHeader, useApi, useToast, fmtDate, fmtTime } from "../../ui";
import { progressTone } from "./util";
import "./cell.css";

function RoomTab({ sch, onChanged }) {
  const toast = useToast();
  const rooms = useApi(() => api.get("/api/exams/rooms"));
  const list = rooms.data?.rooms || [];
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { const r = await api.patch(`/api/exams/schedules/${sch.schedule_id}/room`, { room_id: Number(id) }); toast.success(r.message || "Room assigned"); onChanged(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="col">
      <div className="alert alert-info"><FiHome size={18} /><div>Current room: <b>{sch.room || "not set"}</b>. The room must be free at that time and large enough for the registered students.</div></div>
      <Field label="Assign room">
        <select className="select" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Select a room</option>
          {list.map((r) => <option key={r.room_id} value={r.room_id} disabled={r.status !== "Available"}>{r.room_name} - {r.building} ({r.capacity} seats){r.status !== "Available" ? " - unavailable" : ""}</option>)}
        </select>
      </Field>
      <div><button className="btn btn-primary" disabled={!id || busy} onClick={save}>{busy ? "Saving..." : "Assign room"}</button></div>
    </div>
  );
}

function DutyTab({ sch, onChanged }) {
  const toast = useToast();
  const base = `/api/exams/schedules/${sch.schedule_id}/invigilators`;
  const assigned = useApi(() => api.get(base));
  const cands = useApi(() => api.get("/api/lookup/invigilators"));
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const rows = assigned.data?.invigilators || [];
  const taken = new Set(rows.map((r) => r.invigilator_id));
  const free = (cands.data?.data || []).filter((c) => !taken.has(c.user_id));
  const add = async () => {
    setBusy(true);
    try { await api.post(base, { invigilator_id: Number(pick) }); toast.success("Duty assigned"); setPick(""); assigned.reload(); onChanged(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const remove = async (r) => {
    try { await api.del(`${base}/${r.invigilator_id}`); toast.success("Duty removed"); assigned.reload(); onChanged(); }
    catch (e) { toast.error(e.message); }
  };
  return (
    <div className="col">
      <div className="row">
        <select className="select" style={{ flex: 1 }} value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Add faculty / invigilator...</option>
          {free.map((c) => <option key={c.user_id} value={c.user_id}>{c.full_name} ({c.role_name})</option>)}
        </select>
        <button className="btn btn-primary" disabled={!pick || busy} onClick={add}><FiUserPlus /> Assign</button>
      </div>
      <div className="card" style={{ boxShadow: "none" }}>
        <Async state={assigned}>
          {() => <DataTable rows={rows} empty={<Empty icon={<FiUsers />} title="No invigilators assigned" />}
            columns={[
              { key: "full_name", header: "Name", render: (r) => <b>{r.full_name}</b> },
              { key: "email", header: "Email" },
              { key: "x", header: "", render: (r) => <button className="icon-btn" title="Remove" onClick={() => remove(r)}><FiTrash2 /></button> },
            ]} />}
        </Async>
      </div>
    </div>
  );
}

function RosterTab({ sch }) {
  const s = useApi(() => api.get(`/api/exams/schedules/${sch.schedule_id}/roster`));
  return (
    <Async state={s}>
      {(d) => (
        <div className="col">
          <div className="muted fs-13">{d.registered} registered student(s). Room capacity: {d.exam.room_capacity ?? "no room yet"}.</div>
          <div className="card" style={{ boxShadow: "none" }}>
            <DataTable rows={d.students} empty={<Empty icon={<FiUsers />} title="No students registered yet" />}
              columns={[
                { key: "roll_number", header: "Roll no." },
                { key: "full_name", header: "Student" },
                { key: "registration_no", header: "Reg. no." },
                { key: "status", header: "Status", render: (r) => <Badge>{r.status}</Badge> },
              ]} />
          </div>
        </div>
      )}
    </Async>
  );
}

function NotifyTab({ sch }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const send = async () => {
    setBusy(true);
    try { setDone(await api.post(`/api/exams/schedules/${sch.schedule_id}/notify`, {})); toast.success("Notifications sent"); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="col">
      <div className="alert alert-info"><FiBell size={18} /><div>Sends the exam date, time and room to every enrolled student and assigned invigilator. A room must be allocated first.</div></div>
      {done && <div className="alert alert-success">{done.students_notified} student(s) and {done.invigilators_notified} invigilator(s) notified.</div>}
      <div><button className="btn btn-primary" disabled={busy} onClick={send}><FiBell /> {busy ? "Sending..." : "Notify students"}</button></div>
    </div>
  );
}

const TABS = [["room", "Room"], ["duty", "Invigilators"], ["roster", "Student roster"], ["notify", "Notify"]];

export default function Schedules() {
  const state = useApi(() => api.get("/api/exams/overview"));
  const [selId, setSelId] = useState(null);
  const [tab, setTab] = useState("room");
  const sch = (state.data?.exams || []).find((e) => e.schedule_id === selId);

  return (
    <div className="page">
      <PageHeader eyebrow="Examinations" title="Exam Schedules" subtitle="Open a schedule to assign rooms, duties and notify students." />
      <Card pad={false}>
        <Async state={state}>
          {(d) => <DataTable rows={d.exams} onRowClick={(r) => { setSelId(r.schedule_id); setTab("room"); }}
            empty={<Empty icon={<FiCalendar />} title="No exams scheduled">Schedule one from the Approved Papers page.</Empty>}
            columns={[
              { key: "course", header: "Course", render: (e) => <div><b>{e.course_code}</b><div className="muted fs-13">{e.course_name}</div></div> },
              { key: "exam_type", header: "Type" },
              { key: "exam_date", header: "Date", render: (e) => fmtDate(e.exam_date) },
              { key: "time", header: "Time", render: (e) => `${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}` },
              { key: "room", header: "Room" },
              { key: "registered", header: "Students" },
              { key: "invigilators", header: "Invigilators" },
              { key: "progress", header: "Status", render: (e) => <Badge tone={progressTone(e.progress)}>{e.progress}</Badge> },
            ]} />}
        </Async>
      </Card>
      {sch && (
        <Modal size="lg" title={`${sch.course_code} - ${sch.course_name}`} onClose={() => setSelId(null)}>
          <div className="muted fs-13" style={{ marginBottom: 14 }}>{sch.exam_type} - {fmtDate(sch.exam_date)} - {fmtTime(sch.start_time)} to {fmtTime(sch.end_time)}</div>
          <div className="tabs">{TABS.map(([k, l]) => <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>)}</div>
          {tab === "room" && <RoomTab sch={sch} onChanged={state.reload} />}
          {tab === "duty" && <DutyTab sch={sch} onChanged={state.reload} />}
          {tab === "roster" && <RosterTab sch={sch} />}
          {tab === "notify" && <NotifyTab sch={sch} />}
        </Modal>
      )}
    </div>
  );
}
