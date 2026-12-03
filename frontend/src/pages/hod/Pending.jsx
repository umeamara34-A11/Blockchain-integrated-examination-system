import { useNavigate } from "react-router-dom";
import { FiClipboard, FiChevronRight } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, DataTable, Badge, Async, Empty, useApi, fmtDateTime } from "../../ui";
import "./hod.css";

export default function Pending() {
  const nav = useNavigate();
  const state = useApi(() => api.get("/api/papers/pending").then((r) => r.papers || []), []);
  return (
    <div className="page">
      <PageHeader eyebrow="Paper Vetting" title="Pending Papers" subtitle="Papers from your department waiting for your review." />
      <Card pad={false}>
        <Async state={state}>{(rows) => (
          <DataTable rows={rows} onRowClick={(r) => nav(`/hod/review/${r.paper_id}`)} columns={[
            { key: "course", header: "Course", render: (r) => <div><b>{r.course_code}</b><div className="fs-12 faint">{r.course_name}</div></div> },
            { key: "exam_type", header: "Exam", render: (r) => <Badge tone="brand">{r.exam_type}</Badge> },
            { key: "total_marks", header: "Marks" },
            { key: "submitted_at", header: "Submitted", render: (r) => fmtDateTime(r.submitted_at) },
            { key: "status", header: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "go", header: "", className: "right", render: () => <span className="btn btn-sm btn-soft">Review <FiChevronRight /></span> },
          ]} empty={<Empty icon={<FiClipboard />} title="All caught up">No papers are waiting for review.</Empty>} />
        )}</Async>
      </Card>
    </div>
  );
}
