import { Link, useNavigate } from "react-router-dom";
import { FiClipboard, FiCheckCircle, FiXCircle, FiLink } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, Stat, DataTable, Badge, Async, Empty, useApi, fmtDateTime } from "../../ui";
import "./hod.css";

export default function Dashboard() {
  const nav = useNavigate();
  const state = useApi(async () => {
    const [p, h, l] = await Promise.all([api.get("/api/papers/pending"), api.get("/api/papers/history"), api.get("/api/ledger/verify").catch(() => null)]);
    return { pending: p.papers || [], history: h.papers || [], ledger: l };
  }, []);
  return (
    <div className="page">
      <PageHeader eyebrow="Head of Department" title="Dashboard" subtitle="Review, sign and approve examination papers for your department." />
      <Async state={state}>{(d) => (
        <>
          <div className="grid grid-4 mb-16">
            <Stat icon={<FiClipboard />} label="Pending papers" value={d.pending.length} tone="amber" />
            <Stat icon={<FiCheckCircle />} label="Approved" value={d.history.filter((x) => x.decision === "Approved").length} tone="green" />
            <Stat icon={<FiXCircle />} label="Rejected" value={d.history.filter((x) => x.decision === "Rejected").length} tone="pink" />
            <Stat icon={<FiLink />} label="Ledger" value={d.ledger ? (d.ledger.verified ? "Intact" : "Alert") : "—"} sub="hash chain check" />
          </div>
          <Card title="Waiting for your review" pad={false} actions={<Link to="/hod/pending" className="btn btn-sm btn-ghost">View all</Link>}>
            <DataTable rows={d.pending} onRowClick={(r) => nav(`/hod/review/${r.paper_id}`)} columns={[
              { key: "course", header: "Course", render: (r) => <div><b>{r.course_code}</b><div className="fs-12 faint">{r.course_name}</div></div> },
              { key: "exam_type", header: "Exam", render: (r) => <Badge tone="brand">{r.exam_type}</Badge> },
              { key: "total_marks", header: "Marks" },
              { key: "submitted_at", header: "Submitted", render: (r) => fmtDateTime(r.submitted_at) },
            ]} empty={<Empty icon={<FiCheckCircle />} title="All caught up">No papers are waiting for review.</Empty>} />
          </Card>
        </>
      )}</Async>
    </div>
  );
}
