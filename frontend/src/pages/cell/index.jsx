import { Navigate, Route, Routes } from "react-router-dom";
import Dashboard from "./Dashboard";
import Papers from "./Papers";
import Schedules from "./Schedules";
import Rooms from "./Rooms";
import Monitoring from "./Monitoring";
import Fees from "./Fees";
import Results from "./Results";
import Ledger from "./Ledger";

export default function Cell() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="papers" element={<Papers />} />
      <Route path="schedules" element={<Schedules />} />
      <Route path="rooms" element={<Rooms />} />
      <Route path="monitoring" element={<Monitoring />} />
      <Route path="fees" element={<Fees />} />
      <Route path="results" element={<Results />} />
      <Route path="ledger" element={<Ledger />} />
      <Route path="*" element={<Navigate to="/cell" replace />} />
    </Routes>
  );
}
