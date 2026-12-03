import { useState } from "react";
import { FiCheck, FiLock, FiShield, FiX } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Field, Modal, PageHeader, fmtDateTime, useApi, useToast } from "../../ui";

export default function ResultApproval() {
  const toast = useToast();
  const st = useApi(() => api.get("/api/results?status=Submitted").then((r) => r.results || []));
  const [sel, setSel] = useState(null); // { row, mode: "approve" | "reject" }
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => { setSel(null); setPassword(""); setReason(""); };

  const submit = async () => {
    setBusy(true);
    try {
      const { row, mode } = sel;
      const r = mode === "approve"
        ? await api.post(`/api/results/${row.result_id}/approve`, { password })
        : await api.post(`/api/results/${row.result_id}/reject`, { reason });
      toast.success(r.message); close(); st.reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const approve = sel?.mode === "approve";
  const invalid = approve ? password.length === 0 : reason.trim().length < 5;

  return (
    <div className="page">
      <PageHeader eyebrow="Results" title="Result approval" subtitle="Approve submitted results for your department. Each approval is signed with your key and recorded on the ledger." />
      <Card pad={false}>
        <Async state={st}>{(rows) => (
          <DataTable rows={rows.map((r) => ({ ...r, id: r.result_id }))} empty={<Empty icon={<FiShield />} title="All caught up">No results are waiting for your approval.</Empty>}
            columns={[
              { key: "student", header: "Student", render: (r) => <div><b>{r.student_name}</b><div className="fs-12 faint">{r.registration_no}</div></div> },
              { key: "course", header: "Course", render: (r) => <div><b>{r.course_code}</b><div className="fs-12 faint">{r.semester_name} · {r.exam_type}</div></div> },
              { key: "marks", header: "Marks", render: (r) => `${Number(r.marks_obtained)}/${Number(r.total_marks)} (${Number(r.percentage).toFixed(1)}%)` },
              { key: "grade", header: "Grade", render: (r) => <Badge tone={r.grade === "F" ? "danger" : "brand"}>{r.grade} · {Number(r.grade_points).toFixed(2)}</Badge> },
              { key: "submitted_at", header: "Submitted", render: (r) => fmtDateTime(r.submitted_at) },
              { key: "act", header: "", className: "right", render: (r) => (
                <div className="row gap-6" style={{ justifyContent: "flex-end" }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => setSel({ row: r, mode: "reject" })}><FiX /> Reject</button>
                  <button className="btn btn-sm btn-primary" onClick={() => setSel({ row: r, mode: "approve" })}><FiCheck /> Approve</button>
                </div>) },
            ]} />
        )}</Async>
      </Card>
      {sel && (
        <Modal title={approve ? "Approve and sign result" : "Reject result"} onClose={close}
          footer={<><button className="btn btn-ghost" onClick={close}>Cancel</button>
            <button className={`btn ${approve ? "btn-primary" : "btn-danger"}`} disabled={invalid || busy} onClick={submit}>{busy ? "Working..." : approve ? "Sign and approve" : "Reject result"}</button></>}>
          <p className="muted">{sel.row.student_name} · {sel.row.course_code} · {Number(sel.row.marks_obtained)}/{Number(sel.row.total_marks)} · grade {sel.row.grade}</p>
          {approve ? (
            <div className="col mt-16">
              <div className="alert alert-info"><FiLock /> Approving creates a SHA-256 fingerprint of this result, signs it with your private RSA key and appends it to the tamper-proof ledger. It cannot be undone.</div>
              <Field label="Confirm your password"><input className="input" type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
            </div>
          ) : (
            <div className="col mt-16">
              <Field label="Reason" hint="The Exam Cell sees this and can correct the marks."><textarea className="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
