import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiCheckCircle, FiDownload, FiMinusCircle, FiShield, FiXCircle } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, Empty, Hash, PageHeader, fmtDateTime, useApi, useToast } from "../../ui";
import PaperStatus from "./PaperStatus";

const label = (k) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function Integrity({ id }) {
  const [run, setRun] = useState(false);
  const st = useApi(() => (run ? api.get(`/api/papers/${id}/verify`) : Promise.resolve(null)), [run, id]);
  return (
    <Card title="Integrity & signature check" actions={<button className="btn btn-sm btn-soft" onClick={() => (run ? st.reload() : setRun(true))}><FiShield /> {run ? "Re-check" : "Verify now"}</button>}>
      {!run ? <p className="muted fs-13">Recomputes the SHA-256 of the stored file and checks the RSA signatures and ledger records.</p> : (
        <Async state={st}>
          {(d) => d && (
            <>
              <div className={`alert ${d.verified ? "alert-success" : "alert-danger"} mb-16`}>
                {d.verified ? <FiCheckCircle size={20} /> : <FiXCircle size={20} />}
                <div><b>{d.verified ? "Paper is authentic and unchanged" : "Verification failed"}</b>{d.message && <div>{d.message}</div>}</div>
              </div>
              {d.checks && Object.entries(d.checks).map(([k, v]) => (
                <div key={k} className="check-row"><span>{label(k)}</span>
                  {v === true ? <Badge tone="success">Pass</Badge> : v === false ? <Badge tone="danger">Fail</Badge> : <span className="faint"><FiMinusCircle /> n/a</span>}</div>
              ))}
              {(d.warnings || []).map((w) => <div key={w} className="alert alert-warn mt-8">{w}</div>)}
            </>
          )}
        </Async>
      )}
    </Card>
  );
}

export default function PaperDetail() {
  const { paperId } = useParams();
  const toast = useToast();
  const st = useApi(() => api.get(`/api/papers/${paperId}/detail`), [paperId]);
  const rep = useApi(() => api.get(`/api/papers/${paperId}/report`), [paperId]);
  const [dl, setDl] = useState(false);
  const download = async () => {
    setDl(true);
    try { await api.download(`/api/papers/${paperId}/download`, `paper-${paperId}.pdf`); }
    catch (e) { toast.error(e.message); } finally { setDl(false); }
  };
  return (
    <div className="page">
      <Async state={st}>
        {({ paper, questions, reviews }) => (
          <>
            <PageHeader eyebrow={<Link to="/faculty/papers" className="row gap-6"><FiArrowLeft /> My papers</Link>}
              title={`${paper.course_code} · ${paper.course_name}`} subtitle={`${paper.exam_type} · ${paper.total_marks} marks · submitted ${fmtDateTime(paper.submitted_at)}`}>
              <Badge>{paper.status}</Badge>
              <button className="btn btn-ghost" onClick={download} disabled={dl}><FiDownload /> Download PDF</button>
            </PageHeader>
            <Card className="mb-16"><PaperStatus status={paper.status} />
              <div className="row wrap mt-16"><span className="faint fs-13">SHA-256</span><Hash value={paper.paper_hash} n={16} /></div></Card>
            <div className="grid grid-main">
              <div className="col gap-16">
                <Card title={`Questions (${questions.length})`}>
                  <div className="col">
                    {questions.map((q) => (
                      <div key={q.question_id} className="q-card">
                        <div className="q-head"><span className="q-no">Q{q.question_no}</span><div className="grow chips">
                          {(q.clos ? q.clos.split(",") : []).map((c) => <Badge key={c} tone="brand">{c}</Badge>)}
                          {q.taxonomy_level && <Badge tone="info">{q.taxonomy_level}</Badge>}</div><b>{q.marks} marks</b></div>
                        <p>{q.question_text}</p>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card title="HOD review">
                  {reviews.length === 0 ? <Empty title="Awaiting review">The HOD has not reviewed this paper yet.</Empty> : (
                    <div className="timeline">
                      {reviews.map((r) => (
                        <div key={r.review_id} className="tl-item">
                          <div className="row wrap"><Badge>{r.decision}</Badge><b>{r.reviewer_name}</b><span className="faint fs-12">{fmtDateTime(r.reviewed_at)}</span></div>
                          {r.review_comment && <p className="muted mt-8">{r.review_comment}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
              <div className="col gap-16">
                <Card title="CLO / PLO alignment">
                  <Async state={rep}>
                    {(r) => (
                      <div className="col">
                        {r.clo_coverage.map((c) => (
                          <div key={c.clo_code}><div className="row-between fs-13"><b>{c.clo_code}</b><span className="faint">{c.questions.join(", ")} · {Math.round(c.marks * 10) / 10} marks ({c.percent}%)</span></div>
                            <div className="cov-bar mt-8"><i style={{ width: `${Math.min(100, c.percent)}%` }} /></div></div>
                        ))}
                        <div className="row wrap">{r.plo_coverage.map((p) => <Badge key={p.plo_code} tone="info">{p.plo_code} {p.percent}%</Badge>)}</div>
                      </div>
                    )}
                  </Async>
                </Card>
                <Integrity id={paperId} />
              </div>
            </div>
          </>
        )}
      </Async>
    </div>
  );
}
