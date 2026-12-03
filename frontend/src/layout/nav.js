import { FiGrid, FiUsers, FiLayers, FiLink, FiActivity, FiFileText, FiClipboard, FiCheckSquare, FiClock, FiBookOpen, FiUpload, FiCalendar, FiHome, FiDollarSign, FiAward, FiShield, FiCamera, FiList, FiBox, FiTarget } from "react-icons/fi";

// Every role's sidebar. `to` paths must exist inside that role's pages/<role>/index.jsx.
export const NAV = {
  1: [
    { label: "Overview", items: [{ to: "/admin", icon: FiGrid, text: "Dashboard", end: true }] },
    { label: "Manage", items: [
      { to: "/admin/users", icon: FiUsers, text: "Users" },
      { to: "/admin/departments", icon: FiLayers, text: "Departments" },
      { to: "/admin/assignments", icon: FiBookOpen, text: "Course Assignments" },
      { to: "/admin/curriculum", icon: FiTarget, text: "CLO / PLO" },
    ] },
    { label: "Trust & Audit", items: [
      { to: "/admin/ledger", icon: FiLink, text: "Blockchain Ledger" },
      { to: "/admin/audit", icon: FiActivity, text: "Audit Logs" },
    ] },
  ],
  4: [
    { label: "Overview", items: [{ to: "/cell", icon: FiGrid, text: "Dashboard", end: true }] },
    { label: "Examinations", items: [
      { to: "/cell/papers", icon: FiFileText, text: "Approved Papers" },
      { to: "/cell/schedules", icon: FiCalendar, text: "Exam Schedules" },
      { to: "/cell/rooms", icon: FiHome, text: "Rooms" },
      { to: "/cell/monitoring", icon: FiActivity, text: "Monitoring" },
    ] },
    { label: "Students", items: [
      { to: "/cell/fees", icon: FiDollarSign, text: "Exam Fees" },
      { to: "/cell/results", icon: FiAward, text: "Results" },
    ] },
    { label: "Trust", items: [{ to: "/cell/ledger", icon: FiLink, text: "Blockchain Ledger" }] },
  ],
  3: [
    { label: "Overview", items: [{ to: "/hod", icon: FiGrid, text: "Dashboard", end: true }] },
    { label: "Paper Vetting", items: [
      { to: "/hod/pending", icon: FiClipboard, text: "Pending Papers" },
      { to: "/hod/history", icon: FiClock, text: "Approval History" },
      { to: "/hod/results", icon: FiAward, text: "Result Approval" },
    ] },
    { label: "Department", items: [
      { to: "/hod/assignments", icon: FiBookOpen, text: "Course Assignments" },
      { to: "/hod/curriculum", icon: FiTarget, text: "CLO / PLO" },
      { to: "/hod/ledger", icon: FiLink, text: "Blockchain Ledger" },
    ] },
  ],
  2: [
    { label: "Overview", items: [{ to: "/faculty", icon: FiGrid, text: "Dashboard", end: true }] },
    { label: "Academic", items: [
      { to: "/faculty/courses", icon: FiBookOpen, text: "My Courses" },
      { to: "/faculty/submit", icon: FiUpload, text: "Submit Paper" },
      { to: "/faculty/papers", icon: FiFileText, text: "My Papers" },
    ] },
    { label: "Exam Duties", items: [{ to: "/faculty/duties", icon: FiCamera, text: "Invigilation Duties" }] },
  ],
  5: [
    { label: "Overview", items: [{ to: "/student", icon: FiGrid, text: "Dashboard", end: true }] },
    { label: "Academics", items: [
      { to: "/student/courses", icon: FiBookOpen, text: "Courses" },
      { to: "/student/exams", icon: FiCalendar, text: "Exams & Roll Slips" },
      { to: "/student/results", icon: FiAward, text: "Results" },
    ] },
  ],
  6: [
    { label: "Overview", items: [{ to: "/invigilator", icon: FiShield, text: "My Duties", end: true }] },
  ],
};
export { FiList, FiBox, FiCheckSquare };
