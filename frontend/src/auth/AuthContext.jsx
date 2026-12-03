import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api/client";

export const ROLES = { 1: "Admin", 2: "Faculty", 3: "HOD", 4: "Exam Cell", 5: "Student", 6: "Invigilator" };
export const ROLE_HOME = { 1: "/admin", 2: "/faculty", 3: "/hod", 4: "/cell", 5: "/student", 6: "/invigilator" };

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } });

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post("/api/users/logout"); } catch { /* token may already be invalid */ }
    localStorage.removeItem("token"); localStorage.removeItem("user"); setUser(null);
  }, []);

  useEffect(() => {
    const expire = () => { localStorage.removeItem("token"); localStorage.removeItem("user"); setUser(null); };
    window.addEventListener("auth:expired", expire);
    return () => window.removeEventListener("auth:expired", expire);
  }, []);

  const value = useMemo(() => ({ user, login, logout, roleName: user ? ROLES[user.role_id] : "", home: user ? ROLE_HOME[user.role_id] : "/login" }), [user, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
