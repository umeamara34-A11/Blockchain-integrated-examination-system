import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Guard from "./auth/Guard";
import { useAuth } from "./auth/AuthContext";
import { Loading } from "./ui";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Verify from "./pages/Verify";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";
import NotFound from "./pages/NotFound";

// Each role owns one folder: pages/<role>/index.jsx renders that role's nested <Routes>.
const Admin = lazy(() => import("./pages/admin"));
const Cell = lazy(() => import("./pages/cell"));
const Hod = lazy(() => import("./pages/hod"));
const Faculty = lazy(() => import("./pages/faculty"));
const Student = lazy(() => import("./pages/student"));
const Invigilator = lazy(() => import("./pages/invigilator"));

export default function App() {
  const { user, home } = useAuth();
  const role = (ids, El) => <Guard roles={ids}><Suspense fallback={<div className="page"><Loading /></div>}><El /></Suspense></Guard>;
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={home} replace /> : <Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify" element={<Verify />} />
      <Route path="/verify/:code" element={<Verify />} />
      <Route path="/admin/*" element={role([1], Admin)} />
      <Route path="/cell/*" element={role([4], Cell)} />
      <Route path="/hod/*" element={role([3], Hod)} />
      <Route path="/faculty/*" element={role([2], Faculty)} />
      <Route path="/student/*" element={role([5], Student)} />
      <Route path="/invigilator/*" element={role([6], Invigilator)} />
      <Route path="/profile" element={<Guard><Profile /></Guard>} />
      <Route path="/notifications" element={<Guard><Notifications /></Guard>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
