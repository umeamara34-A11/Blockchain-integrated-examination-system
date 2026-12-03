import { useState } from "react";
import { FiPlus, FiTrash2, FiBookOpen } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, DataTable, Modal, Field, Async, Badge, useApi, useToast } from "../../ui";
import "./admin.css";

// Shared by Admin and HOD (the backend limits a HOD to their own department).
export default function Assignments() {
  const toast = useToast();
  const list = useApi(() => api.get("/api/assignments").then((r) => r.data || []), []);
  const lookups = useApi(async () => {
    const [f, c, s] = await Promise.all([api.get("/api/lookup/faculty"), api.get("/api/curriculum/courses"), api.get("/api/lookup/semesters")]);
    return { faculty: f.data || [], courses: c.data || [], semesters: s.data || [] };
  }, []);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fFilter, setFFilter] = useState("");

  const create = async () => {
    if (!form.faculty_id || !form.course_id || !form.semester_id) return toast.error("Choose faculty, course and semester");
    setBusy(true);
    try {
      await api.post("/api/assignments", { faculty_id: Number(form.faculty_id), course_id: Number(form.course_id), semester_id: Number(form.semester_id) });
      toast.success("Course assigned"); setForm(null); list.reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.del(`/api/assignments/${del.assignment_id}`); toast.success("Assignment removed"); setDel(null); list.reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const L = lookups.data;

  return (
    <div className="page">
      <PageHeader eyebrow="Manage" title="Course Assignments" subtitle="Faculty can only submit papers for courses assigned to them.">
        <button className="btn btn-primary" onClick={() => setForm({ faculty_id: "", course_id: "", semester_id: L?.semesters.find((s) => s.status === "Active")?.semester_id || "" })} disabled={!L}><FiPlus /> Assign course</button>
      </PageHeader>
      <Card pad={false}>
        <div className="toolbar" style={{ padding: "16px 22px 0" }}>
          <select className="select" value={fFilter} onChange={(e) => setFFilter(e.target.value)}>
            <option value="">All faculty</option>
            {(L?.faculty || []).map((f) => <option key={f.user_id} value={f.user_id}>{f.full_name}</option>)}
          </select>
        </div>
        <Async state={list}>{(rows) => (
          <DataTable rows={rows.filter((r) => !fFilter || String(r.faculty_id) === fFilter)} columns={[
            { key: "course", header: "Course", render: (r) => <div><b>{r.course_code}</b><div className="fs-12 faint">{r.course_name}</div></div> },
            { key: "faculty_name", header: "Faculty" },
            { key: "semester_name", header: "Semester", render: (r) => <Badge tone="brand">{r.semester_name}</Badge> },
            { key: "a", header: "", className: "right", render: (r) => <button className="btn btn-sm btn-danger" onClick={() => setDel(r)}><FiTrash2 /> Remove</button> },
          ]} empty={<div className="empty"><div className="ico"><FiBookOpen /></div><h4>No assignments yet</h4><div className="fs-13">Assign a course to a faculty member to get started.</div></div>} />
        )}</Async>
      </Card>

      {form && (
        <Modal title="Assign a course" onClose={() => setForm(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={create}>{busy ? "Assigning…" : "Assign"}</button></>}>
          <div className="col">
            <Field label="Faculty member"><select className="select" value={form.faculty_id} onChange={(e) => setForm({ ...form, faculty_id: e.target.value })}>
              <option value="">Select…</option>{L.faculty.map((f) => <option key={f.user_id} value={f.user_id}>{f.full_name}</option>)}</select></Field>
            <Field label="Course"><select className="select" value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
              <option value="">Select…</option>{L.courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_code} — {c.course_name}</option>)}</select></Field>
            <Field label="Semester"><select className="select" value={form.semester_id} onChange={(e) => setForm({ ...form, semester_id: e.target.value })}>
              <option value="">Select…</option>{L.semesters.map((s) => <option key={s.semester_id} value={s.semester_id}>{s.semester_name}</option>)}</select></Field>
          </div>
        </Modal>
      )}
      {del && (
        <Modal title="Remove assignment?" onClose={() => setDel(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setDel(null)}>Keep</button><button className="btn btn-danger" disabled={busy} onClick={remove}>{busy ? "Removing…" : "Remove"}</button></>}>
          <p>{del.faculty_name} will no longer be able to submit papers for <b>{del.course_code}</b> in {del.semester_name}.</p>
        </Modal>
      )}
    </div>
  );
}
