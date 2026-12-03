import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { FiBell, FiMenu, FiLogOut, FiUser, FiHexagon, FiShield } from "react-icons/fi";
import { useAuth } from "../auth/AuthContext";
import { NAV } from "./nav";
import { initials, useApi } from "../ui";
import { api } from "../api/client";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

export default function AppShell({ children }) {
  const { user, roleName, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
    const menuRef = useRef(null);
  const notes = useApi(() => api.get("/api/notifications").catch(() => ({ data: [] })), [loc.pathname]);
  const unread = (notes.data?.data || []).filter((n) => !n.is_read).length;

  useEffect(() => { document.documentElement.dataset.theme = "light"; }, []);
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const sections = NAV[user.role_id] || [];
  return (
    <div className="app">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-mark"><FiHexagon /></span>
          <span>ExamChain<small>NUML Examination System</small></span>
        </Link>
        {sections.map((s) => (
          <div key={s.label}>
            <div className="nav-label">{s.label}</div>
            {s.items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                <i.icon /> {i.text}
              </NavLink>
            ))}
          </div>
        ))}
        <div className="side-foot">
          <div className="chain-pill"><span className="pulse" /><div><b style={{ display: "block" }}>Ledger secured</b>SHA-256 · RSA signatures</div></div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Menu"><FiMenu /></button>
          <div className="greet"><b>{greeting()}, {user.full_name.split(" ")[0]}</b><span>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span></div>
          <div className="grow" />
          <Link to="/notifications" className="icon-btn" aria-label="Notifications"><FiBell />{unread > 0 && <span className="dot" />}</Link>
          <div style={{ position: "relative" }} ref={menuRef}>
            <div className="user-chip" onClick={() => setMenu(!menu)}>
              <div className="avatar">{initials(user.full_name)}</div>
              <div><b>{user.full_name}</b><span>{roleName}</span></div>
            </div>
            {menu && (
              <div className="menu">
                <Link to="/profile" onClick={() => setMenu(false)}><FiUser /> Profile & password</Link>
                <Link to="/verify" onClick={() => setMenu(false)}><FiShield /> Public verification</Link>
                <button onClick={async () => { await logout(); nav("/login"); }}><FiLogOut /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
