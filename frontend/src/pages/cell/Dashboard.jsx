import { Link } from "react-router-dom";
import { FiFileText, FiCalendar, FiHome, FiClock, FiAward, FiDollarSign, FiActivity } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, Empty, PageHeader, Stat, useApi, fmtTime } from "../../ui";
import { DateChip } from "./shared";

export default function Dashboard() {
  const papers = useApi(() => api.get("/api/papers/approved"));
  const overview = useApi(() => api.get("/api/exams/overview"));
  const rooms = useApi(() => api.get("/api/exams/rooms"));
  const exams = overview.data?.exams || [];
  const upcoming = exams.filter((e) => e.progress !== "Completed");
  return (
    <div className="page">
      <PageHeader eyebrow="Exam Cell" title="Dashboard" subtitle="Schedules, rooms, duties and results across all departments." />
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <Stat icon={<FiFileText />} label="Approved papers" value={papers.data?.papers?.length} />
        <Stat icon={<FiCalendar />} label="Scheduled exams" value={overview.data ? exams.length : undefined} tone="green" />
        <Stat icon={<FiHome />} label="Rooms" value={rooms.data?.rooms?.length} tone="amber" />
        <Stat icon={<FiClock />} label="Upcoming exams" value={overview.data ? upcoming.length : undefined} tone="pink" />
      </div>
      <div className="grid grid-main">
        <Card title="Upcoming exams" pad={false} actions={<Link className="btn btn-sm btn-ghost" to="/cell/schedules">All schedules</Link>}>
          <Async state={overview}>
            {() => upcoming.length === 0
              ? <Empty icon={<FiCalendar />} title="No upcoming exams">Schedule an exam from an approved paper.</Empty>
              : upcoming.slice(0, 6).map((e) => (
                <div className="cell-list-item" key={e.schedule_id}>
                  <DateChip date={e.exam_date} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="fw-600">{e.course_code} - {e.course_name}</div>
                    <div className="muted fs-13">{e.exam_type} - {fmtTime(e.start_time)}-{fmtTime(e.end_time)} - {e.room || "No room"}</div>
                  </div>
                  <Badge tone={e.progress === "In progress" ? "info" : "warn"}>{e.progress}</Badge>
                </div>
              ))}
          </Async>
        </Card>
        <Card title="Quick actions">
          <div className="cell-quick" style={{ gridTemplateColumns: "1fr" }}>
            <Link to="/cell/papers"><span className="qi"><FiFileText /></span>Schedule an exam</Link>
            <Link to="/cell/monitoring"><span className="qi"><FiActivity /></span>Monitor attendance</Link>
            <Link to="/cell/fees"><span className="qi"><FiDollarSign /></span>Update exam fees</Link>
            <Link to="/cell/results"><span className="qi"><FiAward /></span>Enter results</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
