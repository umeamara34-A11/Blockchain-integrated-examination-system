// Shared UI building blocks. Import from "../../ui" in every page.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { FiInbox, FiX, FiCheckCircle, FiAlertCircle, FiCopy } from "react-icons/fi";

/* ---------- toast ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((message, type = "info") => {
    const id = Math.random().toString(36).slice(2);
    setList((l) => [...l, { id, message, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4200);
  }, []);
  const toast = useCallback((m) => push(m, "info"), [push]);
  toast.success = (m) => push(m, "success");
  toast.error = (m) => push(m, "error");
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts">
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === "error" ? <FiAlertCircle color="var(--danger)" size={20} /> : <FiCheckCircle color={t.type === "success" ? "var(--success)" : "var(--brand)"} size={20} />}
            <div className="fs-13 fw-600">{t.message}</div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- data hook ---------- */
// const { data, loading, error, reload } = useApi(() => api.get("/x"), [deps])
export function useApi(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const fnRef = useRef(fn); fnRef.current = fn;
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    return fnRef.current().then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => setState({ data: null, loading: false, error }));
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, deps);
  return { ...state, reload: load };
}

/* ---------- layout bits ---------- */
export function PageHeader({ eyebrow, title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="crumb">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="row wrap">{children}</div>}
    </div>
  );
}

export function Card({ title, actions, children, pad = true, className = "" }) {
  return (
    <div className={`card ${className}`}>
      {(title || actions) && <div className="card-head"><h3>{title}</h3><div className="row">{actions}</div></div>}
      {pad ? <div className="card-body">{children}</div> : children}
    </div>
  );
}

export function Stat({ icon, label, value, sub, tone = "" }) {
  return (
    <div className="stat">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value ?? "—"}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

const TONES = {
  success: ["approved", "published", "active", "paid", "present", "registered", "available", "confirmed", "completed", "enrolled", "authentic", "waived", "valid", "intact", "scheduled", "conducted"],
  warn: ["pending", "submitted", "draft", "upcoming", "unpaid", "late", "unavailable"],
  danger: ["rejected", "inactive", "absent", "cancelled", "failed", "tampered", "dropped", "locked", "invalid", "not found"],
  info: ["info"],
};
export function toneOf(s) {
  const v = String(s || "").toLowerCase();
  for (const [tone, words] of Object.entries(TONES)) if (words.includes(v)) return tone;
  return "neutral";
}
export function Badge({ children, tone }) {
  return <span className={`badge badge-${tone || toneOf(children)}`}>{children}</span>;
}

export function Empty({ icon, title = "Nothing here yet", children }) {
  return (
    <div className="empty">
      <div className="ico">{icon || <FiInbox />}</div>
      <h4>{title}</h4>
      <div className="fs-13">{children}</div>
    </div>
  );
}

export function Loading({ rows = 4 }) {
  return <div className="col" style={{ padding: 22 }}>{Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton" style={{ height: 20, width: `${95 - i * 9}%` }} />)}</div>;
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-danger"><FiAlertCircle size={20} /><div className="grow"><b>Something went wrong.</b><div>{error.message}</div></div>
      {onRetry && <button className="btn btn-sm btn-ghost" onClick={onRetry}>Retry</button>}</div>
  );
}

/* Loads nothing itself: pass the result of useApi and a render function. */
export function Async({ state, children, empty }) {
  if (state.loading && !state.data) return <Loading />;
  if (state.error) return <div style={{ padding: 22 }}><ErrorBox error={state.error} onRetry={state.reload} /></div>;
  return children(state.data) ?? empty ?? null;
}

/* columns: [{ key, header, render?(row), className? }] */
export function DataTable({ columns, rows, onRowClick, empty }) {
  if (!rows || rows.length === 0) return empty || <Empty />;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{columns.map((c) => <th key={c.key || c.header} className={c.className}>{c.header}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? r[columns[0].key] ?? i} className={onRowClick ? "click" : ""} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => <td key={c.key || c.header} className={c.className}>{c.render ? c.render(r) : (r[c.key] ?? "—")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ title, onClose, children, footer, size }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size === "lg" ? "lg" : ""}`} role="dialog" aria-modal="true">
        <div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close"><FiX /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children, className = "" }) {
  return (
    <div className={`field ${className}`}>
      {label && <label>{label}</label>}
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="err">{error}</span>}
    </div>
  );
}

export function Hash({ value, n = 10 }) {
  const toast = useToast();
  if (!value) return <span className="faint">—</span>;
  const short = value.length > n * 2 + 3 ? `${value.slice(0, n)}…${value.slice(-6)}` : value;
  return (
    <span className="hash" title={value} style={{ cursor: "pointer" }}
      onClick={() => { navigator.clipboard?.writeText(value); toast.success("Copied to clipboard"); }}>
      {short} <FiCopy size={12} />
    </span>
  );
}

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
export const fmtTime = (t) => (t ? String(t).slice(0, 5) : "—");
export const initials = (n = "") => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "U";
