import { Link } from "react-router-dom";
import { FiAward, FiBookOpen, FiCalendar, FiCheckSquare } from "react-icons/fi";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { Async, Badge, Card, Empty, PageHeader, Stat, useApi } from "../../ui";
import ExamRow from "./ExamRow";

export default function Dashboard() {
  const { user } = useAuth();
  const enr = useApi(() => api.get("/api/students/enrollments"));
  const exams = useApi(() => api.get("/api/students/my-exams"));
  const regs = useApi(() => api.get("/api/students/exam-registrations"));
  const res = useApi(() => api.get("/api/results/my-results"));
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (exams.data?.exams || []).filter((e) => e.exam_date >= today);
  return (
    <div className="page">
      <PageHeader eyebrow="Student" title={`Hello, ${user?.full_name?.split(" ")[0] || "Student"}`} subtitle="Your courses, exams and results." />
      <div className="grid grid-4 mb-16">
        <Stat icon={<FiBookOpen />} label="Enrolled courses" value={enr.data && enr.data.enrollments.filter((e) => e.status === "Enrolled").length} />
        <Stat icon={<FiCalendar />} tone="amber" label="Upcoming exams" value={exams.data && upcoming.length} />
        <Stat icon={<FiCheckSquare />} tone="green" label="Registered exams" value={regs.data && regs.data.registrations.filter((r) => r.status === "Registered").length} />
        <Stat icon={<FiAward />} tone="pink" label="Results" value={res.data?.results?.length} />
      </div>
      <Card title="Upcoming exams" pad={false} actions={<Link to="/student/exams" className="btn btn-sm btn-ghost">Exams & roll slips</Link>}>
        <Async state={exams}>
          {() => upcoming.length === 0 ? <Empty icon={<FiCalendar />} title="No upcoming exams">Scheduled exams for your enrolled courses show up here.</Empty>
            : upcoming.map((e) => <ExamRow key={e.schedule_id} e={e} right={e.registration_status === "Registered" ? <Badge tone="success">Registered</Badge> : <Badge tone="warn">Not registered</Badge>} />)}
        </Async>
      </Card>
    </div>
  );
}
