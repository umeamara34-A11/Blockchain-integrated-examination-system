import { Link } from "react-router-dom";
import { FiUsers, FiUserCheck, FiLayers, FiLink, FiActivity, FiBookOpen, FiChevronRight } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, Stat, Badge, Async, Empty, useApi, fmtDateTime } from "../../ui";
import "./admin.css";

export default function Dashboard() {
  const state = useApi(async () => {
    const [u, d, l, a] = await Promise.all([
      api.get("/api/admin/users"), api.get("/api/admin/departments"),
      api.get("/api/ledger/verify").catch(() => null), api.get("/api/audit-logs?limit=100"),
    ]);
    return { users: u.users || [], departments: d.departments || [], ledger: l, logs: a.logs || [] };
  }, []);

  return (
    <div className="page">
      <PageHeader eyebrow="Administrator" title="Dashboard" subtitle="A quick view of accounts, departments and the integrity of the ledger." />
      <Async state={state}>{(d) => (
        <>
          <div className="grid grid-4 mb-16">
            <Stat icon={<FiUsers />} label="Total users" value={d.users.length} />
            <Stat icon={<FiUserCheck />} label="Active users" value={d.users.filter((u) => u.status === "Active").length} tone="green" />
            <Stat icon={<FiLayers />} label="Departments" value={d.departments.length} tone="pink" />
            <Stat icon={<FiLink />} label="Ledger" value={d.ledger ? (d.ledger.verified ? "Intact" : "Alert") : "—"} sub={`${d.logs.length} recent audit events`} tone={d.ledger?.verified === false ? "amber" : "green"} />
          </div>
          <div className="grid grid-main">
            <Card title="Recent activity" pad={false} actions={<Link className="btn btn-sm btn-ghost" to="/admin/audit">View all</Link>}>
              {d.logs.length === 0 ? <Empty title="No activity yet" /> : d.logs.slice(0, 8).map((l) => (
                <div className="logline" key={l.log_id}>
                  <div className="ic"><FiActivity /></div>
                  <div className="grow"><Badge tone="brand">{l.action}</Badge><div className="fs-13 muted mt-8">{l.details || `${l.entity_type || ""} ${l.entity_id || ""}`}</div></div>
                  <span className="fs-12 faint">{fmtDateTime(l.created_at)}</span>
                </div>
              ))}
            </Card>
            <Card title="Quick links">
              <div className="col">
                {[["/admin/users", FiUsers, "Manage users"], ["/admin/departments", FiLayers, "Departments"], ["/admin/assignments", FiBookOpen, "Course assignments"], ["/admin/ledger", FiLink, "Blockchain ledger"]].map(([to, Ic, t]) => (
                  <Link key={to} to={to} className="qlink"><Ic />{t}<FiChevronRight style={{ marginLeft: "auto" }} /></Link>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}</Async>
    </div>
  );
}
