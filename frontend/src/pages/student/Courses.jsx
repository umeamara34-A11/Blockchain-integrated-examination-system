import { useState } from "react";
import { FiBookOpen, FiPlus } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Modal, PageHeader, useApi, useToast } from "../../ui";

export default function Courses() {
  const toast = useToast();
  const [tab, setTab] = useState("mine");
  const mine = useApi(() => api.get("/api/students/enrollments"));
  const avail = useApi(() => api.get("/api/students/available-courses"));
  const [drop, setDrop] = useState(null);
  const [busy, setBusy] = useState(null);
  const active = new Set((mine.data?.enrollments || []).filter((e) => e.status === "Enrolled").map((e) => e.course_id));

  const enroll = async (c) => {
    setBusy(c.course_id);
    try { const r = await api.post("/api/students/enroll", { course_id: c.course_id }); toast.success(`${r.message} (${r.semester})`); mine.reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };
  const doDrop = async () => {
    try { const r = await api.patch(`/api/students/enrollments/${drop.enrollment_id}/drop`); toast.success(r.message); mine.reload(); }
    catch (e) { toast.error(e.message); } finally { setDrop(null); }
  };
  return (
    <div className="page">
      <PageHeader eyebrow="Academics" title="Courses" subtitle="Enroll in courses for the active semester or drop them." />
      <div className="tabs">
        <button className={`tab ${tab === "mine" ? "on" : ""}`} onClick={() => setTab("mine")}>My courses</button>
        <button className={`tab ${tab === "avail" ? "on" : ""}`} onClick={() => setTab("avail")}>Available</button>
      </div>
      <Card pad={false}>
        {tab === "mine" ? (
          <Async state={mine}>
            {(d) => <DataTable rows={d.enrollments} empty={<Empty icon={<FiBookOpen />} title="Not enrolled yet">Open the Available tab to enroll.</Empty>} columns={[
              { key: "course_code", header: "Course", render: (e) => <div><b>{e.course_code}</b><div className="faint fs-12">{e.course_name}</div></div> },
              { key: "credit_hours", header: "Credits" },
              { key: "semester_name", header: "Semester" },
              { key: "status", header: "Status", render: (e) => <Badge tone={e.status === "Completed" ? "success" : undefined}>{e.status}</Badge> },
              { key: "a", header: "", className: "right", render: (e) => e.status === "Enrolled" && <button className="btn btn-sm btn-danger" onClick={() => setDrop(e)}>Drop</button> },
            ]} />}
          </Async>
        ) : (
          <Async state={avail}>
            {(d) => <DataTable rows={d.courses} empty={<Empty title="No courses available" />} columns={[
              { key: "course_code", header: "Course", render: (c) => <div><b>{c.course_code}</b><div className="faint fs-12">{c.course_name}</div></div> },
              { key: "credit_hours", header: "Credits" },
              { key: "a", header: "", className: "right", render: (c) => active.has(c.course_id) ? <Badge tone="success">Enrolled</Badge>
                : <button className="btn btn-sm btn-primary" disabled={busy === c.course_id} onClick={() => enroll(c)}><FiPlus /> Enroll</button> },
            ]} />}
          </Async>
        )}
      </Card>
      {drop && <Modal title="Drop course?" onClose={() => setDrop(null)} footer={<><button className="btn btn-ghost" onClick={() => setDrop(null)}>Keep</button><button className="btn btn-danger" onClick={doDrop}>Drop course</button></>}>
        <p>Drop <b>{drop.course_code} · {drop.course_name}</b>? You can enroll again later in the same semester.</p>
      </Modal>}
    </div>
  );
}
