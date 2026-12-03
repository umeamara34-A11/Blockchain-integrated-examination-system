import { useState } from "react";
import { FiDollarSign } from "react-icons/fi";
import { api } from "../../api/client";
import { Badge, Card, DataTable, Empty, Field, PageHeader, useApi, useToast, fmtTime } from "../../ui";
import { StudentPicker } from "./shared";
import "./cell.css";

export default function Fees() {
  const toast = useToast();
  const sems = useApi(() => api.get("/api/lookup/semesters"));
  const [student, setStudent] = useState(null);
  const [semester, setSemester] = useState("");
  const [status, setStatus] = useState("Paid");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);

  const save = async () => {
    setBusy(true);
    try {
      const r = await api.put("/api/exams/fees", { student_id: student.user_id, semester_id: Number(semester), status });
      toast.success(r.message || "Fee status updated");
      const sn = (sems.data?.data || []).find((s) => String(s.semester_id) === semester)?.semester_name;
      setLog((l) => [{ id: Date.now(), name: student.full_name, reg: student.registration_no, sem: sn, status, at: new Date().toISOString() }, ...l]);
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <PageHeader eyebrow="Students" title="Exam Fees" subtitle="Record whether a student has cleared exam fees for a semester. This is a status flag only; no payment is processed." />
      <div className="grid grid-2">
        <Card title="Set fee status">
          <div className="col">
            <StudentPicker value={student} onChange={setStudent} />
            <Field label="Semester">
              <select className="select" value={semester} onChange={(e) => setSemester(e.target.value)}>
                <option value="">Select semester</option>
                {(sems.data?.data || []).map((s) => <option key={s.semester_id} value={s.semester_id}>{s.semester_name}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option>Paid</option><option>Unpaid</option><option>Waived</option>
              </select>
            </Field>
            <div><button className="btn btn-primary" disabled={!student || !semester || busy} onClick={save}><FiDollarSign /> {busy ? "Saving..." : "Save fee status"}</button></div>
          </div>
        </Card>
        <Card title="Updated this session" pad={false}>
          <DataTable rows={log} empty={<Empty icon={<FiDollarSign />} title="No updates yet">Changes you save appear here.</Empty>}
            columns={[
              { key: "name", header: "Student", render: (r) => <div><b>{r.name}</b><div className="muted fs-13">{r.reg}</div></div> },
              { key: "sem", header: "Semester" },
              { key: "status", header: "Status", render: (r) => <Badge>{r.status}</Badge> },
              { key: "at", header: "Time", render: (r) => fmtTime(new Date(r.at).toTimeString()) },
            ]} />
        </Card>
      </div>
    </div>
  );
}
