import { Navigate, Route, Routes } from "react-router-dom";
import Dashboard from "./Dashboard";
import Courses from "./Courses";
import SubmitPaper from "./SubmitPaper";
import MyPapers from "./MyPapers";
import PaperDetail from "./PaperDetail";
import Duties from "./Duties";
import DutyExam from "./DutyExam";
import "./faculty.css";

export default function Faculty() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="courses" element={<Courses />} />
      <Route path="submit" element={<SubmitPaper />} />
      <Route path="papers" element={<MyPapers />} />
      <Route path="papers/:paperId" element={<PaperDetail />} />
      <Route path="duties" element={<Duties />} />
      <Route path="duties/:scheduleId" element={<DutyExam />} />
      <Route path="*" element={<Navigate to="/faculty" replace />} />
    </Routes>
  );
}
