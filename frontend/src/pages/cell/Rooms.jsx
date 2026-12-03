import { useState } from "react";
import { FiHome, FiPlus } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Field, Modal, PageHeader, useApi, useToast } from "../../ui";
import "./cell.css";

export default function Rooms() {
  const toast = useToast();
  const state = useApi(() => api.get("/api/exams/rooms"));
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ room_name: "", building: "", capacity: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    setBusy(true);
    try {
      await api.post("/api/exams/rooms", { room_name: f.room_name.trim(), building: f.building.trim(), capacity: Number(f.capacity) });
      toast.success("Room created");
      setOpen(false); setF({ room_name: "", building: "", capacity: "" }); state.reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <PageHeader eyebrow="Examinations" title="Rooms" subtitle="Exam halls and their seating capacity.">
        <button className="btn btn-primary" onClick={() => setOpen(true)}><FiPlus /> Add room</button>
      </PageHeader>
      <Card pad={false}>
        <Async state={state}>
          {(d) => <DataTable rows={d.rooms} empty={<Empty icon={<FiHome />} title="No rooms yet">Add a room to start scheduling exams.</Empty>}
            columns={[
              { key: "room_name", header: "Room", render: (r) => <b>{r.room_name}</b> },
              { key: "building", header: "Building" },
              { key: "capacity", header: "Capacity" },
              { key: "status", header: "Status", render: (r) => <Badge>{r.status}</Badge> },
            ]} />}
        </Async>
      </Card>
      {open && (
        <Modal title="Add room" onClose={() => setOpen(false)} footer={<>
          <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !f.room_name || !f.building || !f.capacity} onClick={save}>{busy ? "Saving..." : "Create room"}</button></>}>
          <div className="form-grid">
            <Field label="Room name"><input className="input" value={f.room_name} onChange={set("room_name")} placeholder="Room 201" /></Field>
            <Field label="Building"><input className="input" value={f.building} onChange={set("building")} placeholder="Main Block" /></Field>
            <Field label="Capacity"><input className="input" type="number" min="1" value={f.capacity} onChange={set("capacity")} /></Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
