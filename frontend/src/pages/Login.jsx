import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FiHexagon, FiMail, FiLock, FiEye, FiEyeOff, FiShield, FiKey, FiLink2, FiArrowRight } from "react-icons/fi";
import { useAuth, ROLE_HOME } from "../auth/AuthContext";
import { Field } from "../ui";
import "./public.css";

const DEMO = [["Admin", "admin@numl.edu.pk"], ["Exam Cell", "examcell@numl.edu.pk"], ["HOD", "hod@numl.edu.pk"], ["Faculty", "faculty@numl.edu.pk"], ["Student", "student@numl.edu.pk"], ["Invigilator", "invigilator@numl.edu.pk"]];

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return <Navigate to={ROLE_HOME[user.role_id]} replace />;

  const submit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try { const u = await login(form.email.trim(), form.password); nav(ROLE_HOME[u.role_id], { replace: true }); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth">
      <section className="auth-art">
        <Link to="/" className="brand"><span className="brand-mark"><FiHexagon /></span>ExamChain</Link>
        <div>
          <h2>Secure examinations,<br /><span className="grad-text">verified on chain.</span></h2>
          <p>Sign in to vet papers, manage schedules, take attendance and publish results with cryptographic proof.</p>
          <div className="auth-pts">
            <div><FiShield /> Role-based access with JWT sessions</div>
            <div><FiKey /> RSA signatures on every approval</div>
            <div><FiLink2 /> SHA-256 hashes anchored in an immutable ledger</div>
          </div>
        </div>
        <small style={{ color: "#8e96c7" }}>National University of Modern Languages · Rawalpindi</small>
      </section>

      <section className="auth-form">
        <form className="auth-card" onSubmit={submit}>
          <h1>Welcome back</h1>
          <p>Use your university email to continue.</p>
          <div className="col gap-16">
            <Field label="University email">
              <div className="input-icon"><FiMail /><input className="input" type="email" required autoFocus placeholder="name@numl.edu.pk" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            </Field>
            <Field label="Password">
              <div className="input-icon"><FiLock />
                <input className="input" type={show ? "text" : "password"} required placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow(!show)} aria-label="Show password" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }}>{show ? <FiEyeOff /> : <FiEye />}</button>
              </div>
            </Field>
            {error && <div className="alert alert-danger">{error}</div>}
            <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <span className="spinner" style={{ borderTopColor: "#fff" }} /> : <>Sign in <FiArrowRight /></>}</button>
          </div>
          <div className="demo">
            <b>Demo accounts · password Demo@1234</b>
            <div className="demo-grid">{DEMO.map(([r, e]) => <button type="button" key={r} onClick={() => setForm({ email: e, password: "Demo@1234" })}>{r}</button>)}</div>
          </div>
          <p style={{ marginTop: 22, textAlign: "center", fontSize: 13 }}><Link to="/verify">Verify a document without signing in →</Link></p>
        </form>
      </section>
    </div>
  );
}
