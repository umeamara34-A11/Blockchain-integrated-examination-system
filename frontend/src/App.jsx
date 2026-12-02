import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Papers from "./pages/Papers";
import UploadPaper from "./pages/UploadPaper";
import PaperVetting from "./pages/PaperVetting";
import Blockchain from "./pages/Blockchain";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/papers" element={<Papers />} />
      <Route path="/upload-paper" element={<UploadPaper />} />
      <Route path="/vetting" element={<PaperVetting />} />
      <Route path="/blockchain" element={<Blockchain />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/profile" element={<Profile />} />
    </Routes>
  );
}

export default App;