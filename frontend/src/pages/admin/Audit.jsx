import { useState } from "react";
import { FiDownload } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, DataTable, Badge, Async, Field, useApi, useToast, fmtDateTime } from "../../ui";
import "./admin.css";


export default function Audit() {
  const toast = useToast();
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const all = useApi(() => api.get("/api/audit-logs?limit=500").then((r) => r.logs || []), []);
  const ACTIONS = [...new Set((all.data || []).map((l) => l.action))].sort();
  const ENTITIES = [...new Set((all.data || []).map((l) => l.entity_type).filter(Boolean))].sort();
  const state = useApi(() => {
    const q = new URLSearchParams({ limit: 200 });
    if (action) q.set("action", action);
    if (entity) q.set("entity_type", entity);
    return api.get(`/api/audit-logs?${q}`).then((r) => r.logs || []);
  }, [action, entity]);

  const [sem, setSem] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [fmt, setFmt] = useState("csv");
  const sems = useApi(() => api.get("/api/lookup/semesters").then((r) => r.data || r.semesters || (Array.isArray(r) ? r : [])).catch(() => []), []);
  const rangeQs = () => { const q = new URLSearchParams(); if (sem) q.set("semester_id", sem); if (from) q.set("from", from); if (to) q.set("to", to); return q; };
  const summary = useApi(() => api.get(`/api/audit-logs/summary?${rangeQs()}`), [sem, from, to]);
  const exportReport = () => { const q = rangeQs(); q.set("format", fmt); api.download(`/api/audit-logs/export?${q}`, `audit-report.${fmt}`).then(() => toast.success("Report downloaded")).catch((e) => toast.error(e.message)); };

  const exportCsv = () => api.download("/api/audit-logs/export", "audit-logs.csv").then(() => toast.success("Export downloaded")).catch((e) => toast.error(e.message));

  return (
    <div className="page">
      <PageHeader eyebrow="Trust & Audit" title="Audit Logs" subtitle="A hash-chained record of every sensitive action in the system.">
        <button className="btn btn-primary" onClick={exportCsv}><FiDownload /> Export CSV</button>
      </PageHeader>
      <Card title="Export audit report">
        <div className="form-grid">
          <Field label="Examination cycle">
            <select className="select" value={sem} onChange={(e) => setSem(e.target.value)}>
              <option value="">All time</option>
              {(sems.data || []).map((x) => <option key={x.semester_id} value={x.semester_id}>{x.semester_name}</option>)}
            </select>
          </Field>
          <Field label="From"><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <Field label="Format">
            <select className="select" value={fmt} onChange={(e) => setFmt(e.target.value)}><option value="csv">CSV</option><option value="json">JSON</option></select>
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: "wrap", gap: 8 }}>
          <button className="btn btn-primary" onClick={exportReport}><FiDownload /> Download report</button>
          <span className="muted fs-13">{summary.data ? `${summary.data.total} event(s) in range` : ""}</span>
        </div>
        {summary.data?.actions?.length > 0 && (
          <div className="row" style={{ marginTop: 12, flexWrap: "wrap", gap: 6 }}>
            {summary.data.actions.map((a) => <Badge key={a.action} tone="brand">{a.action}: {a.count}</Badge>)}
          </div>
        )}
      </Card>
      <div style={{ height: 18 }} />
      <Card pad={false}>
        <div className="toolbar" style={{ padding: "16px 22px 0" }}>
          <select className="select" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {ACTIONS.map((a) => <option key={a}>{a}</option>)}
          </select>
          <select className="select" value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">All entities</option>
            {ENTITIES.map((a) => <option key={a}>{a}</option>)}
          </select>
          {(action || entity) && <button className="btn btn-sm btn-ghost" onClick={() => { setAction(""); setEntity(""); }}>Clear</button>}
        </div>
        <Async state={state}>{(rows) => (
          <DataTable rows={rows} columns={[
            { key: "log_id", header: "#" },
            { key: "action", header: "Action", render: (r) => <Badge tone="brand">{r.action}</Badge> },
            { key: "entity_type", header: "Entity", render: (r) => `${r.entity_type || "—"}${r.entity_id ? ` #${r.entity_id}` : ""}` },
            { key: "user_id", header: "User", render: (r) => (r.user_id ? `#${r.user_id}` : "—") },
            { key: "details", header: "Details", render: (r) => <span className="muted fs-13">{r.details || "—"}</span> },
            { key: "ip_address", header: "IP", render: (r) => <span className="mono">{r.ip_address || "—"}</span> },
            { key: "created_at", header: "Time", render: (r) => fmtDateTime(r.created_at) },
          ]} empty={<div className="empty">No log entries match these filters.</div>} />
        )}</Async>
      </Card>
    </div>
  );
}
