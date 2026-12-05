import { useEffect, useState } from "react";
import { api, formatDateTime } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import Table from "../components/Table.jsx";
import Badge from "../components/Badge.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Icon from "../components/Icons.jsx";

export default function AuditLog() {
  const [filters, setFilters] = useState({ table: "RESERVATIONS", action: "", limit: 50 });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const onChange = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function load(nextFilters = filters) {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAudit(nextFilters);
      setRows(Array.isArray(data) ? data : data?.rows || []);
      setLoaded(true);
    } catch (err) {
      setError(err);
      setRows([]);
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }

  async function onLoad(e) {
    e.preventDefault();
    await load(filters);
  }

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns = [
    {
      header: "Time",
      render: (r) => <span className="num">{formatDateTime(r.CHANGED_AT ?? r.changedAt)}</span>,
    },
    { header: "Table", render: (r) => <span className="mono">{r.TABLE_NAME ?? r.tableName ?? "—"}</span> },
    {
      header: "Action",
      render: (r) => <StatusBadge value={r.ACTION ?? r.action} />,
    },
    { header: "Record", render: (r) => <span className="mono">{r.RECORD_ID ?? r.recordId ?? "—"}</span> },
    {
      header: "Old value",
      render: (r) => (
        <span className="mono faint" title={r.OLD_VALUE ?? r.oldValue ?? undefined}>
          {r.OLD_VALUE ?? r.oldValue ?? "—"}
        </span>
      ),
    },
    {
      header: "New value",
      render: (r) => (
        <span className="mono" title={r.NEW_VALUE ?? r.newValue ?? undefined}>
          {r.NEW_VALUE ?? r.newValue ?? "—"}
        </span>
      ),
    },
    { header: "By", render: (r) => r.CHANGED_BY ?? r.changedBy ?? "—" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Operations · Audit trail"
        title="Audit log"
        description={
          <>
            Read-only view of <code className="mono">audit_log</code>. Entries are written by PL/SQL triggers such as{" "}
            <code className="mono">trg_reservations_audit</code> whenever reservation data changes.
          </>
        }
        actions={<Badge tone="neutral" dot>Read-only</Badge>}
      />

      <div className="page-stack">
        <div className="card">
          <form onSubmit={onLoad}>
            <div className="toolbar">
              <div className="field">
                <label htmlFor="table">Table</label>
                <select id="table" name="table" value={filters.table} onChange={onChange}>
                  <option value="">All</option>
                  <option value="RESERVATIONS">RESERVATIONS</option>
                  <option value="PAYMENTS">PAYMENTS</option>
                  <option value="ROOMS">ROOMS</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="action">Action</label>
                <select id="action" name="action" value={filters.action} onChange={onChange}>
                  <option value="">All</option>
                  <option value="INSERT">INSERT</option>
                  <option value="UPDATE">UPDATE</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="limit">Limit</label>
                <input id="limit" name="limit" type="number" min="1" max="500" value={filters.limit} onChange={onChange} />
              </div>
              <div className="form-submit">
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  <Icon name="refresh" size={16} />
                  {loading ? "Loading…" : "Load log"}
                </button>
              </div>
            </div>
          </form>
        </div>

        <ErrorBanner error={error} />

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Entries</div>
              <div className="card-subtitle">Newest changes first, capped by the selected limit.</div>
            </div>
            {loaded && !error ? (
              <div className="card-meta">
                <strong>{rows.length}</strong> row{rows.length === 1 ? "" : "s"}
              </div>
            ) : null}
          </div>
          <Table
            columns={columns}
            rows={rows}
            empty={loaded ? "No audit entries match the filters." : "Load the audit log to view entries."}
            emptyIcon="fileText"
            rowKey={(r) => r.LOG_ID ?? r.logId}
          />
        </div>
      </div>
    </div>
  );
}
