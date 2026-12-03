import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiHexagon, FiUploadCloud, FiShield, FiCheck, FiX, FiAlertTriangle, FiSearch } from "react-icons/fi";
import { api } from "../api/client";
import { Field, fmtDate } from "../ui";
import "./public.css";

const kindOf = (s) => {
  const v = String(s || "").toLowerCase();
  if (v === "authentic") return "ok";
  if (/tamper|not found/.test(v)) return "bad";
  return "warn";
};

function Banner({ out }) {
  const label = out.status || out.result || "Result";
  const kind = kindOf(label);
  const rows = [
    ["Document type", out.document_type], ["Student", out.student_name], ["Registration no.", out.registration_no],
    ["Semester", out.semester], ["GPA", out.gpa ?? null], ["CGPA", out.cgpa ?? null],
    ["Issued", out.issued_at ? fmtDate(out.issued_at) : null], ["Block", out.block ? `#${out.block.block_number}` : out.block_number ? `#${out.block_number}` : null],
    ["Ledger hash", out.block?.tx_hash ? `${out.block.tx_hash.slice(0, 22)}...` : null], ["Code", out.verification_code],
    ["Paper status", out.paper_status],
  ].filter(([, v]) => v !== null && v !== undefined && v !== "");
  return (
    <div className={`result ${kind}`} role="status">
      <div className="ri">{kind === "ok" ? <FiCheck /> : kind === "bad" ? <FiX /> : <FiAlertTriangle />}</div>
      <div className="grow">
        <h3>{label}</h3>
        <p className="muted fs-13">{out.message || out.reason || out.note || ""}</p>
        {rows.length > 0 && (
          <dl className="kv mt-8" style={{ gridTemplateColumns: "130px 1fr" }}>
            {rows.map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + "v"} className={k === "Ledger hash" || k === "Code" ? "mono" : ""}>{String(v)}</dd>])}
          </dl>
        )}
      </div>
    </div>
  );
}

export default function Verify() {
  const { code: urlCode } = useParams();
  const nav = useNavigate();
  const [tab, setTab] = useState(urlCode ? "code" : "upload");
  const [file, setFile] = useState(null);
  const [ref, setRef] = useState("");
  const [code, setCode] = useState(urlCode || "");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef();

  const reset = (t) => { setTab(t); setOut(null); setErr(""); };
  const lookup = async (c) => {
    setBusy(true); setErr(""); setOut(null);
    try { setOut(await api.get(`/api/public/marksheet/${encodeURIComponent(c.trim())}`)); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  useEffect(() => {
    if (!urlCode) return undefined;
    let live = true;
    api.get(`/api/public/marksheet/${encodeURIComponent(urlCode)}`).then((o) => live && (setOut(o), setErr(""))).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [urlCode]);

  const run = async () => {
    setBusy(true); setErr(""); setOut(null);
    const form = new FormData(); form.append("document", file); if (ref) form.append("reference", ref);
    try { setOut(await api.publicUpload("/api/public/verify", form)); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="verify-wrap">
      <div className="verify-card">
        <Link to="/" className="brand" style={{ color: "var(--text)", padding: "0 0 24px" }}><span className="brand-mark"><FiHexagon /></span>ExamChain</Link>
        <div className="card card-pad">
          <h1 style={{ fontSize: 28 }}>Verify a document</h1>
          <p className="muted mt-8 mb-16">Check a university marksheet or exam paper against the tamper-proof ledger. No login required.</p>
          <div className="tabs">
            <button className={`tab ${tab === "upload" ? "on" : ""}`} onClick={() => reset("upload")}>Upload PDF</button>
            <button className={`tab ${tab === "code" ? "on" : ""}`} onClick={() => reset("code")}>Marksheet code</button>
          </div>
          {tab === "upload" ? (
            <>
              <div className={`drop ${drag ? "on" : ""}`} onClick={() => input.current.click()}
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); setFile(e.dataTransfer.files[0]); }}>
                <FiUploadCloud size={34} color="var(--brand)" />
                <div className="fw-600 mt-8">{file ? file.name : "Drop a PDF here or click to browse"}</div>
                <div className="fs-12 faint">PDF only · up to 10 MB</div>
                <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => setFile(e.target.files[0])} />
              </div>
              <Field label="Reference number (optional)" hint="Paper ID or marksheet code printed on the document, if you have one." className="mt-16">
                <input className="input" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. 12 or MS-1A2B3C4D5E6F7A8B" />
              </Field>
              <button className="btn btn-primary btn-lg btn-block mt-16" disabled={!file || busy} onClick={run}>{busy ? <span className="spinner" style={{ borderTopColor: "#fff" }} /> : <><FiShield /> Verify document</>}</button>
            </>
          ) : (
            <>
              <Field label="Marksheet verification code" hint="Printed under the QR code on the marksheet. Scanning the QR code opens this page automatically.">
                <input className="input mono" value={code} onChange={(e) => setCode(e.target.value)} placeholder="MS-1A2B3C4D5E6F7A8B"
                  onKeyDown={(e) => e.key === "Enter" && code.trim() && (urlCode ? lookup(code) : nav(`/verify/${encodeURIComponent(code.trim())}`))} />
              </Field>
              <button className="btn btn-primary btn-lg btn-block mt-16" disabled={!code.trim() || busy}
                onClick={() => (urlCode === code.trim() ? lookup(code) : nav(`/verify/${encodeURIComponent(code.trim())}`))}>
                {busy ? <span className="spinner" style={{ borderTopColor: "#fff" }} /> : <><FiSearch /> Look up marksheet</>}
              </button>
            </>
          )}
          {err && <div className="alert alert-danger mt-16">{err}</div>}
          {out && <Banner out={out} />}
        </div>
      </div>
    </div>
  );
}
