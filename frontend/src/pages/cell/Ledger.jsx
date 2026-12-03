import { FiCheckCircle, FiAlertTriangle, FiLink, FiRefreshCw } from "react-icons/fi";
import { api } from "../../api/client";
import { Async, Badge, Card, DataTable, Empty, Hash, PageHeader, Stat, useApi, fmtDateTime } from "../../ui";
import "./cell.css";

export default function Ledger() {
  const health = useApi(() => api.get("/api/ledger/verify"));
  const blocks = useApi(() => api.get("/api/ledger/blocks?limit=50"));
  const reload = () => { health.reload(); blocks.reload(); };
  const v = health.data;
  return (
    <div className="page">
      <PageHeader eyebrow="Trust" title="Blockchain Ledger" subtitle="Read-only view of the tamper-evident hash chain.">
        <button className="btn btn-ghost" onClick={reload}><FiRefreshCw /> Re-verify</button>
      </PageHeader>
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <Stat icon={v?.verified === false ? <FiAlertTriangle /> : <FiCheckCircle />} tone={v?.verified === false ? "pink" : "green"} label="Ledger health" value={v ? (v.verified ? "Intact" : "Problem") : undefined} />
        <Stat icon={<FiLink />} label="Blocks checked" value={v?.ledger?.checked} sub={v?.ledger?.intact ? "Chain unbroken" : v ? `Broken at tx ${v.ledger.broken_at_tx_id}` : undefined} />
        <Stat icon={<FiLink />} tone="amber" label="Audit entries" value={v?.audit_trail?.checked} sub={v?.audit_trail?.intact ? "Trail intact" : "Trail broken"} />
        <Stat icon={<FiCheckCircle />} tone="green" label="Anchor" value={v?.anchor?.status} sub={v?.anchor?.ok ? "Matches" : "Mismatch"} />
      </div>
      <Card title="Recent blocks" className="mb-16" style={{ marginBottom: 18 }}>
        <Async state={blocks}>
          {(d) => d.blocks.length === 0 ? <Empty icon={<FiLink />} title="No blocks yet">Blocks are added as papers are approved and attendance is recorded.</Empty> : (
            <div className="cell-chain">
              {d.blocks.slice(0, 8).reverse().map((b) => (
                <div className="cell-block" key={b.tx_id}>
                  <h5>Block #{b.block_number}</h5>
                  <div><Badge tone="info">{b.document_type}</Badge></div>
                  <div className="muted" style={{ margin: "6px 0 2px" }}>Hash</div><Hash value={b.tx_hash} n={6} />
                </div>
              ))}
            </div>
          )}
        </Async>
      </Card>
      <Card title="All blocks" pad={false}>
        <Async state={blocks}>
          {(d) => <DataTable rows={d.blocks} empty={<Empty icon={<FiLink />} title="No blocks yet" />}
            columns={[
              { key: "block_number", header: "Block", render: (b) => <b>#{b.block_number}</b> },
              { key: "document_type", header: "Type", render: (b) => <Badge tone="info">{b.document_type}</Badge> },
              { key: "reference_id", header: "Ref" },
              { key: "document_hash", header: "Document hash", render: (b) => <Hash value={b.document_hash} /> },
              { key: "tx_hash", header: "Block hash", render: (b) => <Hash value={b.tx_hash} /> },
              { key: "status", header: "Status", render: (b) => <Badge tone="success">{b.status}</Badge> },
              { key: "created_at", header: "Time", render: (b) => fmtDateTime(b.created_at) },
            ]} />}
        </Async>
      </Card>
    </div>
  );
}
