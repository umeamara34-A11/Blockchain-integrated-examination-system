import { useNavigate } from "react-router-dom";
import { FiClock } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, DataTable, Badge, Async, Empty, useApi, fmtDateTime } from "../../ui";
import "./hod.css";

export default function History() {
  const nav = useNavigate();
  const state = useApi(() => api.get("/api/papers/history").then((r) => r.papers || []), []);
  return (
    <div className="page">
      <PageHeader eyebrow="Paper Vetting" title="Approval History" subtitle="Every decision you have signed. Click a row to open the paper." />
      <Card pad={false}>
        <Async state={state}>{(rows) => (
          <DataTable rows={rows.map((r, i) => ({ ...r, id: `${r.paper_id}-${i}` }))} onRowClick={(r) => nav(`/hod/review/${r.paper_id}`)} columns={[
            { key: "course", header: "Course", render: (r) => <div><b>{r.course_code}</b><div className="fs-12 faint">{r.course_name}</div></div> },
            { key: "faculty_name", header: "Faculty" },
            { key: "exam_type", header: "Exam" },
            { key: "decision", header: "Decision", render: (r) => <Badge>{r.decision}</Badge> },
            { key: "review_comment", header: "Comment", render: (r) => <span className="muted fs-13">{r.review_comment || "—"}</span> },
            { key: "reviewed_at", header: "Date", render: (r) => fmtDateTime(r.reviewed_at) },
          ]} empty={<Empty icon={<FiClock />} title="No decisions yet">Papers you approve or reject will appear here.</Empty>} />
        )}</Async>
      </Card>
    </div>
  );
}
