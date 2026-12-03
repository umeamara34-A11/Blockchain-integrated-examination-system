import { FiClock, FiMapPin } from "react-icons/fi";
import { Badge, fmtTime } from "../../ui";

export default function ExamRow({ e, right }) {
  const d = new Date(`${e.exam_date}T00:00`);
  return (
    <div className="exam-row">
      <div className="exam-date"><b>{d.getDate()}</b><span>{d.toLocaleString("en-GB", { month: "short" })}</span></div>
      <div>
        <div className="row wrap"><b>{e.course_code} · {e.course_name}</b><Badge tone="brand">{e.exam_type}</Badge></div>
        <div className="exam-meta"><span><FiClock /> {fmtTime(e.start_time)} – {fmtTime(e.end_time)}</span><span><FiMapPin /> {e.room || "Room TBA"}</span>
          {e.roll_number && <span className="mono">{e.roll_number}</span>}</div>
      </div>
      <div className="row">{right}</div>
    </div>
  );
}
