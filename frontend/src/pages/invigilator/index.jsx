import { Navigate, Route, Routes } from "react-router-dom";
import { DutiesList, ExamConsole } from "./ExamConsole";

export default function Invigilator() {
  return (
    <Routes>
      <Route index element={<DutiesList base="/invigilator/exam" eyebrow="Invigilator" />} />
      <Route path="exam/:scheduleId" element={<ExamConsole back="/invigilator" />} />
      <Route path="*" element={<Navigate to="/invigilator" replace />} />
    </Routes>
  );
}
