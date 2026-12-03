import { useEffect } from "react";
import { Link } from "react-router-dom";
import { FiHexagon, FiShield, FiLock, FiCheckCircle, FiTarget, FiActivity, FiFileText, FiArrowRight, FiKey, FiUsers, FiAward, FiCamera, FiBookOpen, FiCalendar, FiLink2 } from "react-icons/fi";
import "./public.css";

const FEATURES = [
  [FiLock, "Encrypted paper vault", "Every question paper is AES-encrypted at rest and only released to authorised roles at the right time."],
  [FiKey, "RSA digital signatures", "Faculty and HOD sign each paper and decision with their own key pair, so every approval is non-repudiable."],
  [FiLink2, "Tamper-proof ledger", "SHA-256 hashes of papers, attendance and results are chained into an append-only blockchain ledger."],
  [FiTarget, "CLO / PLO alignment", "Each question is mapped to Course Learning Outcomes and an alignment report is produced before HOD review."],
  [FiCamera, "QR attendance", "Invigilators scan student roll-slip QR codes; every scan is timestamped and hashed on the ledger."],
  [FiShield, "Public verification", "Employers and universities can upload a document and instantly see whether it is authentic or tampered."],
];
const FLOW = [["Faculty submits", "PDF + CLO mapping"], ["HOD vets", "Review & sign"], ["Ledger anchors", "Hash on chain"], ["Exam Cell schedules", "Rooms & duties"], ["Students sit exam", "QR attendance"], ["Results published", "Verifiable marksheet"]];
const ROLES = [[FiUsers, "Admin", "Users, departments, audit trail and ledger health."], [FiCalendar, "Exam Cell", "Schedules, rooms, fees, duties and results."], [FiFileText, "Faculty", "Prepare, sign and submit papers; invigilate."], [FiCheckCircle, "HOD", "Review, comment, approve or reject with signature."], [FiBookOpen, "Student", "Enrol, register for exams, download roll slips."], [FiAward, "Public", "Verify any document without logging in."]];

export default function Landing() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="land">
      <nav className="l-nav"><div className="l-nav-in">
        <Link to="/" className="brand"><span className="brand-mark"><FiHexagon /></span>ExamChain</Link>
        <div className="l-links"><a href="#features">Features</a><a href="#workflow">Workflow</a><a href="#roles">Roles</a><Link to="/verify">Verify a document</Link></div>
        <Link to="/login" className="btn btn-primary btn-sm">Sign in <FiArrowRight /></Link>
      </div></nav>

      <header className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow"><b>NUML</b> Final Year Project · Software Engineering</span>
            <h1>Examinations you can <span className="grad-text">prove</span>, not just trust.</h1>
            <p className="lead">A blockchain-integrated platform that secures the complete paper lifecycle, from faculty submission and HOD vetting to scheduling, attendance and verifiable results.</p>
            <div className="hero-cta">
              <Link to="/login" className="btn btn-primary btn-lg">Open the portal <FiArrowRight /></Link>
              <Link to="/verify" className="btn btn-light btn-lg"><FiShield /> Verify a document</Link>
            </div>
            <div className="trust"><div><b>SHA-256</b>document hashing</div><div><b>RSA</b>digital signatures</div><div><b>6</b>role dashboards</div></div>
          </div>
          <div className="chain" aria-hidden>
            <div className="blk"><div className="blk-top"><span className="blk-ico"><FiFileText /></span><div><small>Faculty submission</small><b>CS-301 · Final Exam</b></div><span className="blk-ok"><FiCheckCircle /> Signed</span></div><span className="mono">sha256 · 9f2c71ab03d8e45b6a1c…e07d</span></div>
            <div className="blk"><div className="blk-top"><span className="blk-ico"><FiCheckCircle /></span><div><small>HOD review</small><b>CLO alignment · Approved</b></div><span className="blk-ok"><FiKey /> RSA</span></div><span className="mono">sig · 3a91c0f2…b7e4 · verified</span></div>
            <div className="blk"><div className="blk-top"><span className="blk-ico"><FiLink2 /></span><div><small>Ledger block</small><b>Anchored · #14</b></div><span className="blk-ok"><FiActivity /> Immutable</span></div><span className="mono">prev 1d317cb4…0f13 → this a3f19fbb…e159</span></div>
          </div>
        </div>
      </header>

      <section className="sec" id="features"><div className="container">
        <div className="sec-head reveal"><span className="tag">Why ExamChain</span><h2>Security built into every step</h2><p>Cryptography and an append-only ledger replace paper trails and blind trust.</p></div>
        <div className="feat-grid">{FEATURES.map(([I, t, d], i) => <div className="feat reveal" style={{ transitionDelay: `${i * 70}ms` }} key={t}><div className="fi"><I /></div><h3>{t}</h3><p>{d}</p></div>)}</div>
      </div></section>

      <section className="sec alt" id="workflow"><div className="container">
        <div className="sec-head reveal"><span className="tag">Workflow</span><h2>From draft to published result</h2><p>One state machine, one signed approval per transition.</p></div>
        <div className="flow reveal">{FLOW.map(([a, b]) => <div className="flow-step" key={a}><b>{a}</b><span>{b}</span></div>)}</div>
      </div></section>

      <section className="sec" id="roles"><div className="container">
        <div className="sec-head reveal"><span className="tag">Role based</span><h2>A focused workspace for everyone</h2></div>
        <div className="roles">{ROLES.map(([I, t, d]) => <div className="role-card reveal" key={t}><div className="ri"><I /></div><div><b>{t}</b><span>{d}</span></div></div>)}</div>
      </div></section>

      <section className="sec"><div className="container"><div className="cta reveal">
        <h2>Check any document in seconds</h2><p>Drop a PDF into the public verification portal. No account needed, we compare its fingerprint against the ledger.</p>
        <Link to="/verify" className="btn btn-lg"><FiShield /> Go to verification</Link>
      </div></div></section>

      <footer className="container l-foot"><span>© {new Date().getFullYear()} NUML Rawalpindi · Department of Software Engineering</span><span>Noor ul Eman Hasnat · Ume Amara · Ayesha Abbas · Supervisor: Kamran Saeed</span></footer>
    </div>
  );
}
