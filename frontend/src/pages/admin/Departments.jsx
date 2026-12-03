import { useState } from "react";
import { FiPlus, FiEdit2, FiLayers, FiUsers } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, Stat, DataTable, Modal, Field, Async, useApi, useToast, fmtDate } from "../../ui";
import "./admin.css";

export default function Departments() {
  const toast = useToast();
  const state = useApi(() => api.get("/api/admin/departments").then((r) => r.departments || []), []);
  const [edit, setEdit] = useState(null); // {id?, name}
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const name = edit.name.trim();
    if (!name) return toast.error("Department name is required");
    setBusy(true);
    try {
      if (edit.id) await api.put(`/api/admin/departments/${edit.id}`, { department_name: name });
      else await api.post("/api/admin/departments", { department_name: name });
      toast.success(edit.id ? "Department renamed" : "Department created");
      setEdit(null); state.reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <PageHeader eyebrow="Manage" title="Departments" subtitle="Departments scope what each HOD and faculty member can see.">
        <button className="btn btn-primary" onClick={() => setEdit({ name: "" })}><FiPlus /> New department</button>
      </PageHeader>
      <Async state={state}>{(rows) => (
        <>
          <div className="grid grid-3 mb-16">
            <Stat icon={<FiLayers />} label="Departments" value={rows.length} />
            <Stat icon={<FiUsers />} label="Active users" value={rows.reduce((a, d) => a + d.active_users, 0)} tone="green" />
            <Stat icon={<FiUsers />} label="Inactive users" value={rows.reduce((a, d) => a + d.inactive_users, 0)} tone="amber" />
          </div>
          <Card pad={false}>
            <DataTable rows={rows} columns={[
              { key: "department_name", header: "Department", render: (r) => <b>{r.department_name}</b> },
              { key: "active_users", header: "Active users" },
              { key: "inactive_users", header: "Inactive" },
              { key: "created_at", header: "Created", render: (r) => fmtDate(r.created_at) },
              { key: "a", header: "", className: "right", render: (r) => <button className="btn btn-sm btn-ghost" onClick={() => setEdit({ id: r.department_id, name: r.department_name })}><FiEdit2 /> Rename</button> },
            ]} />
          </Card>
        </>
      )}</Async>
      {edit && (
        <Modal title={edit.id ? "Rename department" : "New department"} onClose={() => setEdit(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button></>}>
          <Field label="Department name">
            <input className="input" autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && save()} />
          </Field>
        </Modal>
      )}
    </div>
  );
}
