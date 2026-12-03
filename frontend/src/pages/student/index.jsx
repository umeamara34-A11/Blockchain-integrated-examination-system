import { Navigate, Route, Routes } from "react-router-dom";
import Dashboard from "./Dashboard";
import Courses from "./Courses";
import Exams from "./Exams";
import Results from "./Results";
import "./student.css";

export default function Student() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="courses" element={<Courses />} />
      <Route path="exams" element={<Exams />} />
      <Route path="results" element={<Results />} />
      <Route path="*" element={<Navigate to="/student" replace />} />
    </Routes>
  );
}
