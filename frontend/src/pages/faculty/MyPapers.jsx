import { Link, useNavigate } from "react-router-dom";
import { FiFileText, FiUpload } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, PageHeader, fmtDate, useApi } from "../../ui";
import PaperStatus from "./PaperStatus";

export default function MyPapers() {
  const nav = useNavigate();
  const st = useApi(() => api.get("/api/papers/my-papers"));
  return (
    <div className="page">
      <PageHeader eyebrow="Academic" title="My papers" subtitle="Every paper you submitted and where it is in the vetting pipeline.">
        <Link to="/faculty/submit" className="btn btn-primary"><FiUpload /> Submit paper</Link>
      </PageHeader>
      <Card pad={false}>
        <Async state={st}>
          {(d) => <DataTable rows={d.papers} onRowClick={(p) => nav(`/faculty/papers/${p.paper_id}`)}
            empty={<Empty icon={<FiFileText />} title="No papers submitted">Papers you submit will be tracked here.</Empty>}
            columns={[
              { key: "course_code", header: "Course", render: (p) => <div><b>{p.course_code}</b><div className="faint fs-12">{p.course_name}</div></div> },
              { key: "exam_type", header: "Type", render: (p) => <Badge tone="brand">{p.exam_type}</Badge> },
              { key: "total_marks", header: "Marks" },
              { key: "progress", header: "Progress", render: (p) => <PaperStatus status={p.status} /> },
              { key: "status", header: "Status", render: (p) => <Badge>{p.status}</Badge> },
              { key: "submitted_at", header: "Submitted", render: (p) => fmtDate(p.submitted_at) },
            ]} />}
        </Async>
      </Card>
    </div>
  );
}
