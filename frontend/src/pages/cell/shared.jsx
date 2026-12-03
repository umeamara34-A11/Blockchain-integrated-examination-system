import { useEffect, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { api } from "../../api/client";
import { Field } from "../../ui";
import { day } from "./util";
import "./cell.css";

export function DateChip({ date }) {
  const x = day(date);
  return <div className="cell-date"><b>{x.d}</b><span>{x.m}</span></div>;
}

// Searchable student picker backed by /api/lookup/students
export function StudentPicker({ value, onChange, label = "Student" }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  const [done, setDone] = useState(null);
  const busy = done !== q;
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      api.get(`/api/lookup/students?search=${encodeURIComponent(q)}`)
        .then((r) => { if (live) { setRows(r.data || []); setDone(q); } })
        .catch(() => { if (live) { setRows([]); setDone(q); } });
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  return (
    <Field label={label} hint={value ? `Selected: ${value.full_name} (${value.registration_no || value.email})` : "Search by name, registration no. or email"}>
      <div className="search" style={{ minWidth: 0 }}><FiSearch /><input placeholder="Search students..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="cell-pick">
        {rows.length === 0 && <div className="muted fs-13" style={{ padding: 12 }}>{busy ? "Searching..." : "No students found"}</div>}
        {rows.map((s) => (
          <button type="button" key={s.user_id} className={value?.user_id === s.user_id ? "on" : ""} onClick={() => onChange(s)}>
            <span>{s.full_name}</span><span className="mono faint">{s.registration_no || ""}</span>
          </button>
        ))}
      </div>
    </Field>
  );
}
