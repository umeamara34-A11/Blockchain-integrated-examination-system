import { Navigate } from "react-router-dom";
import { useAuth, ROLE_HOME } from "./AuthContext";
import AppShell from "../layout/AppShell";

// <Guard roles={[1]}>...</Guard>  -> sends visitors to /login or to their own home
export default function Guard({ roles, children, shell = true }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role_id)) return <Navigate to={ROLE_HOME[user.role_id]} replace />;
  return shell ? <AppShell>{children}</AppShell> : children;
}
