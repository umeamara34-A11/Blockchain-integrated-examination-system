import { QRCodeSVG } from "qrcode.react";
import { FiDownload, FiPrinter, FiShield } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Modal, fmtDate, fmtTime, useApi, useToast } from "../../ui";

export default function RollSlip({ registrationId, onClose }) {
  const toast = useToast();
  const st = useApi(() => api.get(`/api/students/roll-slip/${registrationId}`), [registrationId]);
  return (
    <Modal title="Roll number slip" size="lg" onClose={onClose}
      footer={<><button className="btn btn-ghost no-print" onClick={onClose}>Close</button><button className="btn btn-soft no-print" onClick={() => api.download(`/api/students/roll-slip/${registrationId}/pdf`, `roll-slip-${registrationId}.pdf`).catch((e) => toast.error(e.message))}><FiDownload /> Download PDF</button><button className="btn btn-primary no-print" onClick={() => window.print()}><FiPrinter /> Print / Save as PDF</button></>}>
      <Async state={st}>
        {({ slip: s }) => (
          <div className="slip print-area">
            <div className="slip-top"><div><h3>ExamChain</h3><div className="fs-13" style={{ opacity: .85 }}>Examination roll number slip</div></div><FiShield size={28} /></div>
            <div className="slip-body">
              <div className="col">
                <div><div className="faint fs-12">ROLL NUMBER</div><div className="slip-roll">{s.roll_number}</div></div>
                <dl className="kv" style={{ gridTemplateColumns: "110px 1fr" }}>
                  <dt>Student</dt><dd>{s.full_name}</dd>
                  <dt>Reg. no.</dt><dd>{s.registration_no || "—"}</dd>
                  <dt>Course</dt><dd>{s.course_code} · {s.course_name}</dd>
                  <dt>Exam</dt><dd>{s.exam_type} ({s.total_marks} marks)</dd>
                  <dt>Date</dt><dd>{fmtDate(s.exam_date)}</dd>
                  <dt>Time</dt><dd>{fmtTime(s.start_time)} – {fmtTime(s.end_time)}</dd>
                  <dt>Room</dt><dd>{s.room || "To be announced"}</dd>
                </dl>
              </div>
              <div className="center"><div className="qr-box"><QRCodeSVG value={s.qr_token} size={170} level="M" /></div>
                <div className="faint fs-12 mt-8">Show this QR to the invigilator</div></div>
            </div>
            <div className="slip-foot">Bring a valid ID card. This QR code is unique to your registration and is used to mark your attendance.</div>
          </div>
        )}
      </Async>
    </Modal>
  );
}
