import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { FiArrowLeft, FiDownload, FiCheck, FiX, FiShield, FiLock, FiAlertTriangle } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, Badge, Modal, Field, Async, Empty, ErrorBox, Loading, useApi, useToast, fmtDateTime } from "../../ui";
import "./hod.css";

const CHECK_LABELS = {
  file_hash_matches: "PDF matches its fingerprint",
  file_encrypted: "PDF stored encrypted",
  faculty_signature_valid: "Faculty signature valid",
  questions_bound_to_signature: "Questions bound to signature",
  details_bound_to_signature: "Paper details bound to signature",
  hod_signature_valid: "HOD signature valid",
  status_matches_signed_decision: "Status matches signed decision",
  status_matches_ledger: "Status matches ledger",
  ledger_record_present: "Ledger record present",
  ledger_hash_matches: "Ledger hash matches paper",
  ledger_chain_intact: "Ledger chain intact",
  blockchain_matches: "On-chain record matches",
};

function Steps({ status }) {
  const flow = ["Submitted", "HOD Review", status === "Rejected" ? "Rejected" : "Approved"];
  const at = status === "Pending" ? 1 : 2;
  return (
    <div className="steps">
      {flow.map((s, i) => <span key={s} className={`step ${i < at ? "done" : i === at ? (status === "Rejected" ? "" : "now") : ""}`}
        style={i === at && status === "Rejected" ? { background: "var(--danger-bg)", color: "var(--danger)" } : i === at && status !== "Pending" ? { background: "var(--success-bg)", color: "var(--success)" } : undefined}>{s}</span>)}
    </div>
  );
}

function PdfPreview({ id }) {
  const [url, setUrl] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let u; let dead = false;
    api.blobUrl(`/api/papers/${id}/download`).then((x) => { u = x; if (!dead) setUrl(x); }).catch((e) => !dead && setErr(e));
    return () => { dead = true; if (u) URL.revokeObjectURL(u); };
  }, [id]);
  if (err) return <ErrorBox error={err} />;
  if (!url) return <Loading rows={3} />;
  return <iframe title="Paper PDF" className="pdf-frame" src={url} />;
}

export default function ReviewPaper() {
  const { paperId } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const detail = useApi(() => api.get(`/api/papers/${paperId}/detail`), [paperId]);
  const report = useApi(() => api.get(`/api/papers/${paperId}/report`).catch((e) => ({ unavailable: e.message })), [paperId]);
  const verify = useApi(() => api.get(`/api/papers/${paperId}/verify`).catch((e) => ({ unavailable: e.message })), [paperId]);

  const [comment, setComment] = useState("");
  const [decision, setDecision] = useState(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const askDecision = (d) => {
    if (d === "Rejected" && comment.trim().length < 5) return toast.error("Please give a reason of at least 5 characters to reject");
    setPassword(""); setDecision(d);
  };
  const submit = async () => {
    if (!password) return toast.error("Enter your password to sign");
    setBusy(true);
    try {
      await api.patch(`/api/papers/review/${paperId}`, { status: decision, review_comment: comment.trim() || undefined, password });
      toast.success(`Paper ${decision.toLowerCase()} and signed`);
      nav("/hod/pending");
    } catch (e) { toast.error(e.message); setBusy(false); }
  };

  return (
    <div className="page">
      <Async state={detail}>{({ paper, questions, reviews }) => {
        const readOnly = paper.status !== "Pending";
        return (
          <>
            <PageHeader eyebrow="Paper Vetting" title="Review Paper" subtitle={readOnly ? "Read-only view. A decision has already been signed." : "Check the paper, its CLO alignment and integrity, then sign your decision."}>
              <Link to={readOnly ? "/hod/history" : "/hod/pending"} className="btn btn-ghost"><FiArrowLeft /> Back</Link>
              <button className="btn btn-ghost" onClick={() => api.download(`/api/papers/${paperId}/download`, `paper-${paperId}.pdf`).catch((e) => toast.error(e.message))}><FiDownload /> Download PDF</button>
            </PageHeader>

            <Card className="mb-16">
              <div className="rv-hero">
                <div>
                  <h2>{paper.course_code} · {paper.course_name}</h2>
                  <div className="mt-8"><Steps status={paper.status} /></div>
                </div>
                <Badge>{paper.status}</Badge>
              </div>
              <div className="rv-meta">
                <div><span>Exam</span><b>{paper.exam_type}</b></div>
                <div><span>Total marks</span><b>{paper.total_marks}</b></div>
                <div><span>Faculty</span><b>{paper.faculty_name}</b></div>
                <div><span>Submitted</span><b>{fmtDateTime(paper.submitted_at)}</b></div>
              </div>
            </Card>

            <div className="rv-layout">
              <div className="col gap-16">
                <Card title="Questions" pad={false}>
                  <div style={{ padding: "0 22px" }}>
                    {questions.length === 0 ? <Empty title="No questions recorded" /> : questions.map((q) => (
                      <div className="q-item" key={q.question_id}>
                        <div className="q-no">{q.question_no}</div>
                        <div className="grow">
                          <div>{q.question_text}</div>
                          <div className="q-tags">
                            <Badge tone="neutral">{q.marks} marks</Badge>
                            {q.taxonomy_level && <Badge tone="info">Bloom {q.taxonomy_level}</Badge>}
                            {(q.clos || "").split(",").filter(Boolean).map((c) => <Badge key={c} tone="brand">{c}</Badge>)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card title="CLO / PLO alignment">
                  <Async state={report}>{(r) => r.unavailable ? <div className="muted fs-13">{r.unavailable}</div> : (
                    <div className="grid grid-2" style={{ gap: 28 }}>
                      <div>
                        <h4 className="mb-16">Course learning outcomes</h4>
                        {r.clo_coverage.map((c) => (
                          <div className="cov" key={c.clo_code}>
                            <div className="row-between"><b>{c.clo_code} <span className="faint fs-12">{c.questions.join(", ")}</span></b><span className="fs-13">{c.marks} marks · {c.percent}%</span></div>
                            <div className="bar mt-8"><i style={{ width: `${Math.min(c.percent, 100)}%` }} /></div>
                            <div className="fs-12 faint mt-8">{c.description}</div>
                          </div>
                        ))}
                      </div>
                      <div>
                        <h4 className="mb-16">Program learning outcomes</h4>
                        {r.plo_coverage.map((c) => (
                          <div className="cov" key={c.plo_code}>
                            <div className="row-between"><b>{c.plo_code}</b><span className="fs-13">{c.percent}%</span></div>
                            <div className="bar mt-8"><i style={{ width: `${Math.min(c.percent, 100)}%` }} /></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}</Async>
                </Card>

                <Card title="Paper PDF"><PdfPreview id={paperId} /></Card>
              </div>

              <div className="rv-side">
                <Card title="Integrity check" actions={<Async state={verify}>{(v) => v.unavailable ? null : <Badge tone={v.verified ? "success" : "danger"}>{v.verified ? "Verified" : "Failed"}</Badge>}</Async>}>
                  <Async state={verify}>{(v) => v.unavailable ? <div className="muted fs-13">{v.unavailable}</div> : (
                    <>
                      {Object.entries(v.checks).map(([k, val]) => (
                        <div className="chk" key={k}>
                          <span className={`dot2 ${val === true ? "ok" : val === false ? "no" : "na"}`}>{val === true ? <FiCheck /> : val === false ? <FiX /> : "–"}</span>
                          <span className={val === null ? "faint" : ""}>{CHECK_LABELS[k] || k}</span>
                        </div>
                      ))}
                      {v.warnings?.map((w) => <div key={w} className="alert alert-warn mt-8"><FiAlertTriangle size={18} /><div>{w}</div></div>)}
                    </>
                  )}</Async>
                </Card>

                <Card title="Previous comments">
                  {reviews.length === 0 ? <div className="muted fs-13">No decisions recorded yet.</div> : (
                    <div className="timeline">
                      {reviews.map((r) => (
                        <div className="tl-item" key={r.review_id}>
                          <div className="row"><Badge>{r.decision}</Badge><span className="fs-12 faint">{fmtDateTime(r.reviewed_at)}</span></div>
                          <div className="fs-13 mt-8">{r.review_comment || <span className="faint">No comment</span>}</div>
                          <div className="fs-12 faint">{r.reviewer_name}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                {!readOnly && (
                  <Card title="Your decision">
                    <div className="col">
                      <Field label="Comment" hint="Required (5+ characters) when rejecting">
                        <textarea className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Feedback for the faculty member…" />
                      </Field>
                      <div className="row">
                        <button className="btn btn-success grow" onClick={() => askDecision("Approved")}><FiCheck /> Approve</button>
                        <button className="btn btn-danger grow" onClick={() => askDecision("Rejected")}><FiX /> Reject</button>
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            </div>

            {decision && (
              <Modal title={`Sign & ${decision === "Approved" ? "approve" : "reject"}`} onClose={() => !busy && setDecision(null)}
                footer={<><button className="btn btn-ghost" disabled={busy} onClick={() => setDecision(null)}>Cancel</button>
                  <button className={`btn ${decision === "Approved" ? "btn-success" : "btn-danger"}`} disabled={busy} onClick={submit}>{busy ? "Signing…" : `Confirm ${decision === "Approved" ? "approval" : "rejection"}`}</button></>}>
                <div className="col">
                  <div className="sign-note"><FiShield size={20} style={{ flex: "none" }} /><div>This is your <b>digital signature</b>. Your decision is signed with your RSA private key and anchored as a block on the tamper-evident ledger. It cannot be changed afterwards.</div></div>
                  <Field label="Confirm with your password">
                    <div className="input-icon"><FiLock /><input className="input" type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} /></div>
                  </Field>
                </div>
              </Modal>
            )}
          </>
        );
      }}</Async>
    </div>
  );
}
