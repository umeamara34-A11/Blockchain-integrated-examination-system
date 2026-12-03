import { Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./Dashboard";
import Users from "./Users";
import Departments from "./Departments";
import Assignments from "./Assignments";
import Ledger from "./Ledger";
import Audit from "./Audit";
import Curriculum from "./Curriculum";

export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="users" element={<Users />} />
      <Route path="departments" element={<Departments />} />
      <Route path="assignments" element={<Assignments />} />
      <Route path="ledger" element={<Ledger />} />
      <Route path="audit" element={<Audit />} />
      <Route path="curriculum/*" element={<Curriculum />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
