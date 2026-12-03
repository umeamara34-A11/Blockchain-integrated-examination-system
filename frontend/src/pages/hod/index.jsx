import { Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./Dashboard";
import Pending from "./Pending";
import ReviewPaper from "./ReviewPaper";
import History from "./History";
import Assignments from "./Assignments";
import Ledger from "./Ledger";
import Curriculum from "./Curriculum";
import ResultApproval from "./ResultApproval";

export default function HodRoutes() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="pending" element={<Pending />} />
      <Route path="review/:paperId" element={<ReviewPaper />} />
      <Route path="history" element={<History />} />
      <Route path="assignments" element={<Assignments />} />
      <Route path="ledger" element={<Ledger />} />
      <Route path="curriculum/*" element={<Curriculum />} />
      <Route path="results/*" element={<ResultApproval />} />
      <Route path="*" element={<Navigate to="/hod" replace />} />
    </Routes>
  );
}
