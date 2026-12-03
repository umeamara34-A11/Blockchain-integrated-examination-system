import { useState } from "react";
import { FiBookOpen, FiTarget } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Empty, Modal, PageHeader, useApi } from "../../ui";

function CourseModal({ id, onClose }) {
  const st = useApi(() => api.get(`/api/curriculum/courses/${id}`), [id]);
  return (
    <Modal title={st.data ? `${st.data.course.course_code} · ${st.data.course.course_name}` : "Course"} size="lg" onClose={onClose}
      footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}>
      <Async state={st}>
        {(d) => d.clos.length === 0 ? <Empty icon={<FiTarget />} title="No CLOs defined" /> : (
          <div className="col">
            {d.clos.map((c) => (
              <div key={c.clo_id} className="q-card">
                <div className="row wrap"><Badge tone="brand">{c.clo_code}</Badge>
                  {c.plos.map((p) => <Badge key={p} tone="info">{p}</Badge>)}</div>
                <p className="mt-8">{c.clo_description}</p>
              </div>
            ))}
          </div>
        )}
      </Async>
    </Modal>
  );
}

export default function Courses() {
  const mine = useApi(() => api.get("/api/assignments/mine"));
  const all = useApi(() => api.get("/api/curriculum/courses"));
  const [open, setOpen] = useState(null);
  const cloCount = (id) => all.data?.data?.find((c) => c.course_id === id)?.clo_count;
  return (
    <div className="page">
      <PageHeader eyebrow="Academic" title="My courses" subtitle="Courses assigned to you. Open a course to see its CLOs and mapped PLOs." />
      <Async state={mine}>
        {(d) => d.data.length === 0 ? (
          <div className="card"><Empty icon={<FiBookOpen />} title="No courses assigned">Your HOD assigns courses to you for each semester.</Empty></div>
        ) : (
          <div className="grid grid-3">
            {d.data.map((c) => (
              <div key={c.assignment_id} className="card hover course-card" onClick={() => setOpen(c.course_id)}>
                <div className="row-between"><Badge tone="brand">{c.course_code}</Badge><Badge tone="neutral">{c.semester_name}</Badge></div>
                <h3 className="mt-16">{c.course_name}</h3>
                <div className="faint fs-13 mt-8"><FiTarget /> {cloCount(c.course_id) ?? "…"} CLOs</div>
              </div>
            ))}
          </div>
        )}
      </Async>
      {open && <CourseModal id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
