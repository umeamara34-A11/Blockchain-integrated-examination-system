import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiLock } from "react-icons/fi";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Card, Field, PageHeader, initials, useToast } from "../ui";

export default function Profile() {
  const { user, roleName, logout } = useAuth();
  const toast = useToast(); const nav = useNavigate();
  const [f, setF] = useState({ old_password: "", new_password: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (f.new_password !== f.confirm) return toast.error("New passwords do not match");
    setBusy(true);
    try { await api.post("/api/users/change-password", { old_password: f.old_password, new_password: f.new_password }); toast.success("Password changed. Please sign in again."); await logout(); nav("/login"); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="page">
      <PageHeader eyebrow="Account" title="Profile" subtitle="Your details and security settings." />
      <div className="grid grid-2">
        <Card title="Your details">
          <div className="row gap-16 mb-16"><div className="avatar" style={{ width: 64, height: 64, fontSize: 22, borderRadius: 18 }}>{initials(user.full_name)}</div><div><h3>{user.full_name}</h3><div className="muted">{roleName}</div></div></div>
          <dl className="kv"><dt>Email</dt><dd>{user.email}</dd><dt>Role</dt><dd>{roleName}</dd><dt>User ID</dt><dd>#{user.user_id}</dd><dt>Department</dt><dd>{user.department_id ? `#${user.department_id}` : "University-wide"}</dd></dl>
        </Card>
        <Card title="Change password">
          <form className="col gap-16" onSubmit={submit}>
            <Field label="Current password"><input className="input" type="password" required value={f.old_password} onChange={(e) => setF({ ...f, old_password: e.target.value })} /></Field>
            <Field label="New password" hint="At least 8 characters with upper, lower case and a number."><input className="input" type="password" required value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} /></Field>
            <Field label="Confirm new password"><input className="input" type="password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
            <button className="btn btn-primary" disabled={busy}><FiLock /> Update password</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
