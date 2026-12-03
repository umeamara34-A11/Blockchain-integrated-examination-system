import { FiBell, FiCheck } from "react-icons/fi";
import { api } from "../api/client";
import { Async, Card, Empty, PageHeader, fmtDateTime, useApi, useToast } from "../ui";

export default function Notifications() {
  const q = useApi(() => api.get("/api/notifications"));
  const toast = useToast();
  const read = async (id) => { try { await api.patch(`/api/notifications/${id}/read`); q.reload(); } catch (e) { toast.error(e.message); } };
  return (
    <div className="page">
      <PageHeader eyebrow="Inbox" title="Notifications" subtitle="Updates about papers, schedules and results." />
      <Card pad={false}>
        <Async state={q}>{(d) => (d.data?.length ? (
          <div className="col" style={{ gap: 0 }}>{d.data.map((n) => (
            <div key={n.notification_id} className="row" style={{ padding: "16px 22px", borderBottom: "1px solid var(--border)", opacity: n.is_read ? 0.6 : 1 }}>
              <div className="avatar" style={{ width: 38, height: 38 }}><FiBell /></div>
              <div className="grow"><b>{n.title}</b><div className="muted fs-13">{n.message}</div><div className="faint fs-12">{fmtDateTime(n.created_at)}</div></div>
              {!n.is_read && <button className="btn btn-sm btn-soft" onClick={() => read(n.notification_id)}><FiCheck /> Mark read</button>}
            </div>))}</div>
        ) : <Empty icon={<FiBell />} title="You're all caught up">New notifications will appear here.</Empty>)}</Async>
      </Card>
    </div>
  );
}
