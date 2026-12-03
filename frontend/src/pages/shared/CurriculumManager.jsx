import { useState } from "react";
import { FiPlus, FiEdit2, FiTrash2, FiDownload, FiUpload, FiCheck, FiBookOpen } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, DataTable, Badge, Empty, Loading, ErrorBox, Modal, Field, useApi, useToast } from "../../ui";

const LEVELS = [
  ...["C1", "C2", "C3", "C4", "C5", "C6"].map((l) => ({ v: l, g: "Cognitive" })),
  ...["P1", "P2", "P3", "P4", "P5", "P6", "P7"].map((l) => ({ v: l, g: "Psychomotor" })),
  ...["A1", "A2", "A3", "A4", "A5"].map((l) => ({ v: l, g: "Affective" })),
];
const BASE = "/api/curriculum-admin";
const SAMPLE = "course_code,course_name,credit_hours,clo_code,clo_description,taxonomy_level,plo_codes\nCS-999,Sample Course,3,CLO1,Explain the core concepts of the subject,C2,PLO1;PLO2";

function Confirm({ title, children, onYes, onClose, busy, label = "Delete" }) {
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-danger" disabled={busy} onClick={onYes}>{busy ? "Working..." : label}</button>
    </>}>{children}</Modal>
  );
}

export default function CurriculumManager({ scope = "admin" }) {
  const toast = useToast();
  const programs = useApi(() => api.get(`${BASE}/programs`).then((r) => r.data || []), []);
  const [pick, setPick] = useState("");
  const programId = pick || (programs.data?.length ? String(programs.data[0].program_id) : "");
  const setProgramId = (v) => { setPick(v); setCourseId(""); };
  const [courseId, setCourseId] = useState("");
  const [tab, setTab] = useState("clos");
  const [modal, setModal] = useState(null); // {type, data}
  const [busy, setBusy] = useState(false);

  const overview = useApi(() => (programId ? api.get(`${BASE}/programs/${programId}/overview`) : Promise.resolve(null)), [programId]);
  const course = useApi(() => (courseId ? api.get(`${BASE}/courses/${courseId}`) : Promise.resolve(null)), [courseId]);

  const plos = overview.data?.plos || [];
  const courses = overview.data?.courses || [];
  const clos = course.data?.clos || [];
  const program = programs.data?.find((p) => String(p.program_id) === programId);

  const refresh = () => { overview.reload(); if (courseId) course.reload(); };
  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); toast.success(ok); setModal(null); refresh(); }
    catch (e) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const toggle = async (clo, plo, on) => {
    try {
      await api.put(`${BASE}/mapping`, { clo_id: clo.clo_id, plo_id: plo.plo_id, mapped: on });
      course.reload();
    } catch (e) { toast.error(e.message); }
  };

  const download = (fmt) => api.download(`${BASE}/programs/${programId}/export?format=${fmt}`, `curriculum.${fmt}`)
    .then(() => toast.success("Export downloaded")).catch((e) => toast.error(e.message));

  return (
    <div className="page">
      <PageHeader eyebrow={scope === "hod" ? "Department" : "Administration"} title="Curriculum"
        subtitle="Define courses, CLOs and PLOs, map them, or import them in bulk.">
        {programId && <>
          <button className="btn" onClick={() => download("csv")}><FiDownload /> CSV</button>
          <button className="btn" onClick={() => download("json")}><FiDownload /> JSON</button>
          <button className="btn btn-primary" onClick={() => setModal({ type: "import" })}><FiUpload /> Import</button>
        </>}
      </PageHeader>

      {programs.loading && !programs.data ? <Loading /> : programs.error ? <ErrorBox error={programs.error} onRetry={programs.reload} /> :
        !programs.data?.length ? <Card><Empty icon={<FiBookOpen />} title="No programs available">Your account has no programs to manage.</Empty></Card> : (<>
        <Card>
          <div className="form-grid">
            <Field label="Program">
              <select className="select" value={programId} onChange={(e) => setProgramId(e.target.value)}>
                {programs.data.map((p) => <option key={p.program_id} value={p.program_id}>{p.program_name} ({p.department_name})</option>)}
              </select>
            </Field>
            <Field label="Course" hint={`${courses.length} course(s) in ${program?.program_name || "program"}`}>
              <select className="select" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">Select a course...</option>
                {courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_code} - {c.course_name}</option>)}
              </select>
            </Field>
          </div>
        </Card>

        <div className="tabs" style={{ margin: "18px 0 12px" }}>
          {[["clos", "Courses & CLOs"], ["plos", "Program PLOs"], ["map", "CLO x PLO matrix"]].map(([k, l]) =>
            <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>)}
        </div>

        {overview.loading && !overview.data ? <Loading /> : overview.error ? <ErrorBox error={overview.error} onRetry={overview.reload} /> : <>
          {tab === "clos" && (<>
            <Card title="Courses" pad={false} actions={<button className="btn btn-sm btn-primary" onClick={() => setModal({ type: "course", data: {} })}><FiPlus /> Add course</button>}>
              <DataTable rows={courses} onRowClick={(r) => setCourseId(String(r.course_id))}
                empty={<Empty title="No courses yet">Add a course or import a curriculum file.</Empty>}
                columns={[
                  { key: "course_code", header: "Code", render: (r) => <span className="mono fw-600">{r.course_code}</span> },
                  { key: "course_name", header: "Course" },
                  { key: "credit_hours", header: "Cr. Hrs" },
                  { key: "clo_count", header: "CLOs", render: (r) => <Badge tone={r.clo_count ? "success" : "neutral"}>{r.clo_count}</Badge> },
                  { key: "a", header: "", render: (r) => <div className="row" onClick={(e) => e.stopPropagation()}>
                    <button className="icon-btn" aria-label="Edit course" onClick={() => setModal({ type: "course", data: r })}><FiEdit2 /></button>
                    <button className="icon-btn" aria-label="Delete course" onClick={() => setModal({ type: "delcourse", data: r })}><FiTrash2 /></button></div> },
                ]} />
            </Card>
            <div style={{ height: 18 }} />
            <Card title={course.data ? `CLOs - ${course.data.course.course_code}` : "CLOs"} pad={false}
              actions={courseId && <button className="btn btn-sm btn-primary" onClick={() => setModal({ type: "clo", data: {} })}><FiPlus /> Add CLO</button>}>
              {!courseId ? <Empty title="Select a course">Choose a course above to edit its CLOs.</Empty> :
                course.loading && !course.data ? <Loading /> : course.error ? <ErrorBox error={course.error} onRetry={course.reload} /> :
                <DataTable rows={clos} empty={<Empty title="No CLOs for this course">Add the first CLO.</Empty>} columns={[
                  { key: "clo_code", header: "CLO", render: (r) => <span className="mono fw-600">{r.clo_code}</span> },
                  { key: "clo_description", header: "Description" },
                  { key: "taxonomy_level", header: "Level", render: (r) => <Badge tone="brand">{r.taxonomy_level}</Badge> },
                  { key: "p", header: "PLOs", render: (r) => r.plo_ids.length ? plos.filter((p) => r.plo_ids.includes(p.plo_id)).map((p) => p.plo_code).join(", ") : <span className="muted">none</span> },
                  { key: "a", header: "", render: (r) => <div className="row">
                    <button className="icon-btn" aria-label="Edit CLO" onClick={() => setModal({ type: "clo", data: r })}><FiEdit2 /></button>
                    <button className="icon-btn" aria-label="Delete CLO" onClick={() => setModal({ type: "delclo", data: r })}><FiTrash2 /></button></div> },
                ]} />}
            </Card>
          </>)}

          {tab === "plos" && (
            <Card title="Program Learning Outcomes" pad={false} actions={<button className="btn btn-sm btn-primary" onClick={() => setModal({ type: "plo", data: {} })}><FiPlus /> Add PLO</button>}>
              <DataTable rows={plos} empty={<Empty title="No PLOs defined">Add the program's learning outcomes.</Empty>} columns={[
                { key: "plo_code", header: "PLO", render: (r) => <span className="mono fw-600">{r.plo_code}</span> },
                { key: "plo_description", header: "Description" },
                { key: "a", header: "", render: (r) => <div className="row">
                  <button className="icon-btn" aria-label="Edit PLO" onClick={() => setModal({ type: "plo", data: r })}><FiEdit2 /></button>
                  <button className="icon-btn" aria-label="Delete PLO" onClick={() => setModal({ type: "delplo", data: r })}><FiTrash2 /></button></div> },
              ]} />
            </Card>
          )}

          {tab === "map" && (
            <Card title="CLO to PLO mapping" pad={false}>
              {!courseId ? <Empty title="Select a course">Pick a course to map its CLOs to PLOs.</Empty> :
                !clos.length || !plos.length ? <Empty title="Nothing to map">The course needs CLOs and the program needs PLOs.</Empty> :
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>CLO</th>{plos.map((p) => <th key={p.plo_id} title={p.plo_description}>{p.plo_code}</th>)}</tr></thead>
                  <tbody>{clos.map((c) => <tr key={c.clo_id}>
                    <td><span className="mono fw-600">{c.clo_code}</span> <span className="muted fs-13">{c.taxonomy_level}</span></td>
                    {plos.map((p) => <td key={p.plo_id}>
                      <input type="checkbox" aria-label={`${c.clo_code} to ${p.plo_code}`} checked={c.plo_ids.includes(p.plo_id)} onChange={(e) => toggle(c, p, e.target.checked)} />
                    </td>)}
                  </tr>)}</tbody></table></div>}
            </Card>
          )}
        </>}
      </>)}

      {modal?.type === "course" && <CourseForm data={modal.data} busy={busy} onClose={() => setModal(null)}
        onSave={(f) => run(() => modal.data.course_id ? api.put(`${BASE}/courses/${modal.data.course_id}`, f) : api.post(`${BASE}/programs/${programId}/courses`, f), "Course saved")} />}
      {modal?.type === "clo" && <CloForm data={modal.data} busy={busy} onClose={() => setModal(null)}
        onSave={(f) => run(() => modal.data.clo_id ? api.put(`${BASE}/clos/${modal.data.clo_id}`, f) : api.post(`${BASE}/courses/${courseId}/clos`, f), "CLO saved")} />}
      {modal?.type === "plo" && <PloForm data={modal.data} busy={busy} onClose={() => setModal(null)}
        onSave={(f) => run(() => modal.data.plo_id ? api.put(`${BASE}/plos/${modal.data.plo_id}`, f) : api.post(`${BASE}/programs/${programId}/plos`, f), "PLO saved")} />}
      {modal?.type === "delcourse" && <Confirm title="Delete course" busy={busy} onClose={() => setModal(null)}
        onYes={() => run(async () => { await api.del(`${BASE}/courses/${modal.data.course_id}`); if (String(modal.data.course_id) === courseId) setCourseId(""); }, "Course deleted")}>
        Delete <b>{modal.data.course_code}</b> and all its CLOs? Courses with papers or enrollments cannot be deleted.</Confirm>}
      {modal?.type === "delclo" && <Confirm title="Delete CLO" busy={busy} onClose={() => setModal(null)}
        onYes={() => run(() => api.del(`${BASE}/clos/${modal.data.clo_id}`), "CLO deleted")}>
        Delete <b>{modal.data.clo_code}</b>? CLOs used by paper questions cannot be deleted.</Confirm>}
      {modal?.type === "delplo" && <Confirm title="Delete PLO" busy={busy} onClose={() => setModal(null)}
        onYes={() => run(() => api.del(`${BASE}/plos/${modal.data.plo_id}`), "PLO deleted")}>
        Delete <b>{modal.data.plo_code}</b>? PLOs that CLOs are mapped to cannot be deleted.</Confirm>}
      {modal?.type === "import" && <ImportModal programId={programId} onClose={() => setModal(null)} onDone={refresh} />}
    </div>
  );
}

function CourseForm({ data, busy, onSave, onClose }) {
  const [f, setF] = useState({ course_code: data.course_code || "", course_name: data.course_name || "", credit_hours: data.credit_hours || 3 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={data.course_id ? "Edit course" : "Add course"} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy} onClick={() => onSave({ ...f, credit_hours: Number(f.credit_hours) })}>{busy ? "Saving..." : "Save"}</button></>}>
      <div className="form-grid">
        <Field label="Course code"><input className="input" value={f.course_code} onChange={set("course_code")} placeholder="CS-301" /></Field>
        <Field label="Credit hours" hint="1 to 6"><input className="input" type="number" min="1" max="6" value={f.credit_hours} onChange={set("credit_hours")} /></Field>
      </div>
      <Field label="Course name"><input className="input" value={f.course_name} onChange={set("course_name")} /></Field>
    </Modal>
  );
}

function CloForm({ data, busy, onSave, onClose }) {
  const [f, setF] = useState({ clo_code: data.clo_code || "", clo_description: data.clo_description || "", taxonomy_level: data.taxonomy_level || "C2" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={data.clo_id ? "Edit CLO" : "Add CLO"} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy} onClick={() => onSave(f)}>{busy ? "Saving..." : "Save"}</button></>}>
      <div className="form-grid">
        <Field label="CLO code"><input className="input" value={f.clo_code} onChange={set("clo_code")} placeholder="CLO1" /></Field>
        <Field label="Taxonomy level">
          <select className="select" value={f.taxonomy_level} onChange={set("taxonomy_level")}>
            {["Cognitive", "Psychomotor", "Affective"].map((g) => <optgroup key={g} label={g}>{LEVELS.filter((l) => l.g === g).map((l) => <option key={l.v}>{l.v}</option>)}</optgroup>)}
          </select>
        </Field>
      </div>
      <Field label="Description" hint="At least 15 characters"><textarea className="textarea" value={f.clo_description} onChange={set("clo_description")} /></Field>
    </Modal>
  );
}

function PloForm({ data, busy, onSave, onClose }) {
  const [f, setF] = useState({ plo_code: data.plo_code || "", plo_description: data.plo_description || "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={data.plo_id ? "Edit PLO" : "Add PLO"} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy} onClick={() => onSave(f)}>{busy ? "Saving..." : "Save"}</button></>}>
      <Field label="PLO code"><input className="input" value={f.plo_code} onChange={set("plo_code")} placeholder="PLO1" /></Field>
      <Field label="Description" hint="At least 15 characters"><textarea className="textarea" value={f.plo_description} onChange={set("plo_description")} /></Field>
    </Modal>
  );
}

function ImportModal({ programId, onClose, onDone }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);

  const body = (dry) => {
    const t = text.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      const j = JSON.parse(t);
      return Array.isArray(j) ? { rows: j, dry_run: dry } : { ...j, dry_run: dry };
    }
    return { csv: text, dry_run: dry };
  };
  const send = async (dry) => {
    setBusy(true);
    try {
      const r = await api.post(`${BASE}/programs/${programId}/import`, body(dry));
      setRes(r);
      if (!dry) { toast.success("Curriculum imported"); onDone(); onClose(); }
    } catch (e) {
      if (e.data?.errors) setRes(e.data); else toast.error(e instanceof SyntaxError ? "That is not valid JSON" : e.message);
    } finally { setBusy(false); }
  };
  const onFile = (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => { setText(t); setRes(null); }); };
  const ok = res && res.dry_run && res.success;

  return (
    <Modal title="Import curriculum" size="lg" onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Close</button>
      <button className="btn" disabled={busy || !text.trim()} onClick={() => send(true)}>{busy ? "Checking..." : "Dry run"}</button>
      <button className="btn btn-primary" disabled={busy || !ok} onClick={() => send(false)}><FiCheck /> Commit import</button></>}>
      <p className="muted fs-13">Paste CSV or JSON, or upload a file. Columns: course_code, course_name, credit_hours, clo_code, clo_description, taxonomy_level, plo_codes (separate PLOs with ;). Existing courses and CLOs are updated. Run a dry run first.</p>
      <div className="row" style={{ margin: "10px 0" }}>
        <input type="file" accept=".csv,.json,.txt" onChange={onFile} />
        <button className="btn btn-sm btn-ghost" onClick={() => { setText(SAMPLE); setRes(null); }}>Insert sample</button>
      </div>
      <textarea className="textarea mono" style={{ minHeight: 160 }} value={text} onChange={(e) => { setText(e.target.value); setRes(null); }} placeholder="Paste CSV or JSON here" />
      {res && (res.errors?.length ? (
        <div className="alert" style={{ marginTop: 12 }}>
          <b>{res.errors.length} problem(s) found</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18, maxHeight: 160, overflow: "auto" }}>
            {res.errors.map((e, i) => <li key={i}>Row {e.row}: {e.message}</li>)}
          </ul>
        </div>
      ) : res.summary && (
        <div className="alert alert-info" style={{ marginTop: 12 }}>
          Looks good: {res.summary.courses} course(s), {res.summary.clos} CLO(s), {res.summary.new_plos} new PLO(s). Click Commit to save.
        </div>
      ))}
    </Modal>
  );
}
