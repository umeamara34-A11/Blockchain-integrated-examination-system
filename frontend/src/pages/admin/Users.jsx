import { useEffect, useState } from "react";
import { FiPlus, FiSearch, FiEdit2, FiKey, FiUserX, FiUserCheck, FiAlertTriangle } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, DataTable, Modal, Field, Badge, Async, useApi, useToast, initials, fmtDate } from "../../ui";
import "./admin.css";

const EMPTY = { full_name: "", email: "", password: "", phone: "", role_id: "", department_id: "" };

export default function Users() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(search), 300); return () => clearTimeout(t); }, [search]);

  const meta = useApi(async () => {
    const [r, d] = await Promise.all([api.get("/api/admin/roles"), api.get("/api/admin/departments")]);
    return { roles: r.roles || [], departments: d.departments || [] };
  }, []);
  const users = useApi(() => {
    const p = new URLSearchParams();
    if (q) p.set("search", q); if (role) p.set("role_id", role); if (dept) p.set("department_id", dept); if (status) p.set("status", status);
    return api.get(`/api/admin/users?${p}`).then((r) => r.users || []);
  }, [q, role, dept, status]);

  const roles = meta.data?.roles || [];
  const departments = meta.data?.departments || [];
  const roleName = (id) => roles.find((r) => r.role_id === id)?.role_name || `Role ${id}`;
  const deptName = (id) => departments.find((d) => d.department_id === id)?.department_name || "—";

  const [form, setForm] = useState(null);     // create or edit
  const [pw, setPw] = useState(null);         // reset password
  const [tog, setTog] = useState(null);       // confirm status
  const [busy, setBusy] = useState(false);

  const run = async (fn, ok, close) => {
    setBusy(true);
    try { await fn(); toast.success(ok); close(); users.reload(); if (ok.includes("created")) meta.reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const needsDept = (id) => [2, 3].includes(Number(id));

  const saveUser = () => {
    const f = form;
    if (!f.full_name.trim() || !f.role_id) return toast.error("Name and role are required");
    if (needsDept(f.role_id) && !f.department_id) return toast.error("Faculty and HOD need a department");
    if (!f.id && (!f.email.trim() || !f.password)) return toast.error("Email and password are required");
    const body = { full_name: f.full_name.trim(), phone: f.phone || undefined, role_id: Number(f.role_id), department_id: f.department_id ? Number(f.department_id) : undefined };
    if (f.id) return run(() => api.put(`/api/admin/users/${f.id}`, body), "User updated", () => setForm(null));
    run(() => api.post("/api/admin/users", { ...body, email: f.email.trim(), password: f.password }), "User created", () => setForm(null));
  };

  const adminRole = roles.find((r) => /admin/i.test(r.role_name))?.role_id;

  return (
    <div className="page">
      <PageHeader eyebrow="Manage" title="Users" subtitle="Create accounts and control who can sign in. Users are deactivated, never deleted, so history stays valid.">
        <button className="btn btn-primary" onClick={() => setForm({ ...EMPTY })} disabled={!meta.data}><FiPlus /> New user</button>
      </PageHeader>
      <Card pad={false}>
        <div className="toolbar" style={{ padding: "16px 22px 0" }}>
          <div className="input-icon grow"><FiSearch /><input className="input" placeholder="Search name, email or reg. no" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="select" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{roles.map((r) => <option key={r.role_id} value={r.role_id}>{r.role_name}</option>)}</select>
          <select className="select" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{departments.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}</select>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option><option>Active</option><option>Inactive</option></select>
        </div>
        <Async state={users}>{(rows) => (
          <DataTable rows={rows} columns={[
            { key: "full_name", header: "User", render: (r) => <div className="ucell"><div className="avatar">{initials(r.full_name)}</div><div><b>{r.full_name}</b><span>{r.email}</span></div></div> },
            { key: "role_id", header: "Role", render: (r) => <Badge tone="brand">{roleName(r.role_id)}</Badge> },
            { key: "department_id", header: "Department", render: (r) => deptName(r.department_id) },
            { key: "status", header: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "last_login", header: "Last login", render: (r) => fmtDate(r.last_login) },
            { key: "a", header: "", render: (r) => (
              <div className="act-row">
                <button className="icon-btn" title="Edit" onClick={() => setForm({ ...EMPTY, id: r.user_id, full_name: r.full_name, email: r.email, phone: r.phone || "", role_id: r.role_id, department_id: r.department_id || "" })}><FiEdit2 /></button>
                <button className="icon-btn" title="Reset password" onClick={() => setPw({ user: r, value: "" })}><FiKey /></button>
                <button className="icon-btn" title={r.status === "Active" ? "Deactivate" : "Activate"} onClick={() => setTog(r)}>{r.status === "Active" ? <FiUserX /> : <FiUserCheck />}</button>
              </div>) },
          ]} empty={<div className="empty">No users match these filters.</div>} />
        )}</Async>
      </Card>

      {form && (
        <Modal title={form.id ? "Edit user" : "New user"} onClose={() => setForm(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={saveUser}>{busy ? "Saving…" : "Save"}</button></>}>
          <div className="form-grid">
            <Field label="Full name" className="full"><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            {!form.id && <Field label="Email"><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>}
            {!form.id && <Field label="Temporary password" hint="Min 8 chars, with upper, lower, number"><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>}
            <Field label="Phone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Role"><select className="select" value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })}><option value="">Select…</option>{roles.map((r) => <option key={r.role_id} value={r.role_id}>{r.role_name}</option>)}</select></Field>
            <Field label="Department" hint={needsDept(form.role_id) ? "Required for this role" : "Optional"}><select className="select" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}><option value="">None</option>{departments.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}</select></Field>
            {adminRole && Number(form.role_id) === adminRole && (
              <div className="alert alert-warn full"><FiAlertTriangle size={20} /><div>The university has a single Administrator. Only choose Admin if you are sure another one is needed.</div></div>
            )}
          </div>
        </Modal>
      )}
      {pw && (
        <Modal title={`Reset password · ${pw.user.full_name}`} onClose={() => setPw(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setPw(null)}>Cancel</button><button className="btn btn-primary" disabled={busy || !pw.value}
            onClick={() => run(() => api.patch(`/api/admin/users/${pw.user.user_id}/password`, { new_password: pw.value }), "Password reset", () => setPw(null))}>{busy ? "Saving…" : "Reset password"}</button></>}>
          <Field label="New password" hint="The user is signed out everywhere and must use this one."><input className="input" type="password" autoFocus value={pw.value} onChange={(e) => setPw({ ...pw, value: e.target.value })} /></Field>
        </Modal>
      )}
      {tog && (
        <Modal title={tog.status === "Active" ? "Deactivate user?" : "Activate user?"} onClose={() => setTog(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setTog(null)}>Cancel</button><button className={`btn ${tog.status === "Active" ? "btn-danger" : "btn-success"}`} disabled={busy}
            onClick={() => run(() => api.patch(`/api/admin/users/${tog.user_id}/status`, { status: tog.status === "Active" ? "Inactive" : "Active" }), tog.status === "Active" ? "User deactivated" : "User activated", () => setTog(null))}>Confirm</button></>}>
          <p><b>{tog.full_name}</b> {tog.status === "Active" ? "will no longer be able to sign in." : "will be able to sign in again."}</p>
        </Modal>
      )}
    </div>
  );
}
