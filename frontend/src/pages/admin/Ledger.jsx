import { FiShieldOff, FiCheckCircle, FiRefreshCw, FiLink, FiBox } from "react-icons/fi";
import { api } from "../../api/client";
import { PageHeader, Card, Stat, Badge, DataTable, Async, Hash, useApi, fmtDateTime } from "../../ui";
import "./admin.css";

export default function Ledger() {
  const health = useApi(() => api.get("/api/ledger/verify"), []);
  const blocks = useApi(() => api.get("/api/ledger/blocks?limit=50").then((r) => r.blocks || []), []);
  const reload = () => { health.reload(); blocks.reload(); };

  return (
    <div className="page">
      <PageHeader eyebrow="Trust & Audit" title="Blockchain Ledger" subtitle="Every submission and decision is sealed in a tamper-evident hash chain.">
        <button className="btn btn-ghost" onClick={reload}><FiRefreshCw /> Re-verify</button>
      </PageHeader>

      <Async state={health}>{(h) => {
        const ok = h.verified;
        return (
          <div className="col gap-16">
            <div className={`health ${ok ? "ok" : "bad"}`}>
              <div className="big">{ok ? <FiCheckCircle /> : <FiShieldOff />}</div>
              <div className="grow">
                <h3>{ok ? "Ledger is intact" : "Integrity problem detected"}</h3>
                <p className="muted fs-13">
                  {ok ? "Every block links to the one before it and the audit trail has not been altered."
                    : `Ledger: ${h.ledger?.intact ? "ok" : "broken"} · Audit trail: ${h.audit_trail?.intact ? "ok" : "broken"} · Anchor: ${h.anchor?.ok ? "ok" : "mismatch"}`}
                </p>
              </div>
              <Badge tone={ok ? "success" : "danger"}>{ok ? "Verified" : "Failed"}</Badge>
            </div>
            <div className="grid grid-4">
              <Stat icon={<FiBox />} label="Ledger blocks" value={h.ledger?.checked ?? h.ledger?.blocks ?? "—"} sub="checked" />
              <Stat icon={<FiLink />} label="Audit entries" value={h.audit_trail?.checked} sub="hash-chained" tone="green" />
              {(h.blocks_by_type || []).slice(0, 2).map((b) => (
                <Stat key={b.document_type} icon={<FiBox />} label={`${b.document_type} blocks`} value={b.total} tone="pink" />
              ))}
            </div>
          </div>
        );
      }}</Async>

      <Card title="Latest blocks" className="mt-24">
        <Async state={blocks}>{(rows) => (
          <div className="chain">
            {rows.slice(0, 6).reverse().map((b) => (
              <div className="chain-block" key={b.tx_id}>
                <div className="no">#{b.block_number}</div>
                <div className="ty">{b.document_type}</div>
                <Hash value={b.tx_hash} n={7} />
              </div>
            ))}
            {rows.length === 0 && <span className="muted">No blocks yet.</span>}
          </div>
        )}</Async>
      </Card>

      <Card title="All blocks" className="mt-24" pad={false}>
        <Async state={blocks}>{(rows) => (
          <DataTable rows={rows} columns={[
            { key: "block_number", header: "Block", render: (r) => <b>#{r.block_number}</b> },
            { key: "document_type", header: "Document", render: (r) => <Badge tone="brand">{r.document_type}</Badge> },
            { key: "reference_id", header: "Ref" },
            { key: "document_hash", header: "Document hash", render: (r) => <Hash value={r.document_hash} /> },
            { key: "tx_hash", header: "Block hash", render: (r) => <Hash value={r.tx_hash} /> },
            { key: "status", header: "Action", render: (r) => <Badge>{r.status}</Badge> },
            { key: "created_at", header: "Time", render: (r) => fmtDateTime(r.created_at) },
          ]} />
        )}</Async>
      </Card>
    </div>
  );
}
