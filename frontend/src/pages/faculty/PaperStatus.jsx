// Status progress: Pending -> Approved/Rejected -> Scheduled
export default function PaperStatus({ status }) {
  const rejected = status === "Rejected";
  const idx = { Pending: 0, Approved: 1, Rejected: 1, Scheduled: 2 }[status] ?? 0;
  const steps = ["Submitted", rejected ? "Rejected" : "Approved", "Scheduled"];
  return (
    <div className="steps">
      {steps.map((s, i) => (
        <span key={s} className={`step ${i < idx ? "done" : i === idx ? "now" : ""}`} style={rejected && i === 1 ? { background: "var(--danger-bg)", color: "var(--danger)" } : undefined}>{s}</span>
      ))}
    </div>
  );
}
