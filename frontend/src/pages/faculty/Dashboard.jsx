import { Link, useNavigate } from "react-router-dom";
import { FiBookOpen, FiClock, FiFileText, FiCheckCircle, FiShield, FiUpload, FiMapPin } from "react-icons/fi";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { Async, Badge, Card, DataTable, Empty, PageHeader, Stat, fmtDate, fmtTime, useApi } from "../../ui";

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const courses = useApi(() => api.get("/api/assignments/mine"));
  const papers = useApi(() => api.get("/api/papers/my-papers"));
  const duties = useApi(() => api.get("/api/invigilator/duties"));
  const pl = papers.data?.papers || [];
  const count = (s) => pl.filter((p) => p.status === s).length;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (duties.data?.duties || []).filter((d) => d.exam_date >= today);
  return (
    <div className="page">
      <PageHeader eyebrow="Faculty" title={`Welcome, ${user?.full_name?.split(" ")[0] || "Faculty"}`} subtitle="Your papers, courses and invigilation duties at a glance.">
        <Link to="/faculty/submit" className="btn btn-primary"><FiUpload /> Submit paper</Link>
      </PageHeader>
      <div className="grid grid-4 mb-16">
        <Stat icon={<FiBookOpen />} label="My courses" value={courses.data?.data?.length} />
        <Stat icon={<FiClock />} tone="amber" label="Pending review" value={papers.data && count("Pending")} sub={`${pl.length} papers submitted`} />
        <Stat icon={<FiCheckCircle />} tone="green" label="Approved / Scheduled" value={papers.data && count("Approved") + count("Scheduled")} sub={`${count("Rejected")} rejected`} />
        <Stat icon={<FiShield />} tone="pink" label="Upcoming duties" value={duties.data && upcoming.length} />
      </div>
      <div className="grid grid-main">
        <Card title="Recent papers" pad={false} actions={<Link to="/faculty/papers" className="btn btn-sm btn-ghost">View all</Link>}>
          <Async state={papers}>
            {() => <DataTable rows={pl.slice(0, 5)} onRowClick={(p) => nav(`/faculty/papers/${p.paper_id}`)}
              empty={<Empty icon={<FiFileText />} title="No papers yet">Submit your first examination paper.</Empty>}
              columns={[
                { key: "course_code", header: "Course", render: (p) => <div><b>{p.course_code}</b><div className="faint fs-12">{p.course_name}</div></div> },
                { key: "exam_type", header: "Type" },
                { key: "total_marks", header: "Marks" },
                { key: "status", header: "Status", render: (p) => <Badge>{p.status}</Badge> },
                { key: "submitted_at", header: "Submitted", render: (p) => fmtDate(p.submitted_at) },
              ]} />}
          </Async>
        </Card>
        <Card title="Upcoming duties" pad={false} actions={<Link to="/faculty/duties" className="btn btn-sm btn-ghost">All</Link>}>
          <Async state={duties}>
            {() => upcoming.length === 0 ? <Empty icon={<FiShield />} title="No upcoming duties" /> : (
              <div className="col" style={{ padding: 18 }}>
                {upcoming.slice(0, 4).map((d) => (
                  <Link key={d.schedule_id} to={`/faculty/duties/${d.schedule_id}`} className="card hover card-pad" style={{ color: "inherit" }}>
                    <b>{d.course_code}</b> <Badge tone="brand">{d.exam_type}</Badge>
                    <div className="faint fs-13 mt-8">{fmtDate(d.exam_date)} · {fmtTime(d.start_time)}–{fmtTime(d.end_time)}</div>
                    <div className="faint fs-13"><FiMapPin /> {d.room || "TBA"}</div>
                  </Link>
                ))}
              </div>
            )}
          </Async>
        </Card>
      </div>
    </div>
  );
}
