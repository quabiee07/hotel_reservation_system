import { useEffect, useState } from "react";
import { api, formatDate, localDate } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import Table from "../components/Table.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Icon from "../components/Icons.jsx";

export default function Checkout() {
  const [asOf, setAsOf] = useState(localDate());
  const [dueRows, setDueRows] = useState([]);
  const [dueLoading, setDueLoading] = useState(false);
  const [dueError, setDueError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function loadDue(date = asOf) {
    setDueLoading(true);
    setDueError(null);
    try {
      const data = await api.getCheckoutDue(date);
      setDueRows(Array.isArray(data?.reservations) ? data.reservations : []);
    } catch (err) {
      setDueError(err);
      setDueRows([]);
    } finally {
      setDueLoading(false);
    }
  }

  useEffect(() => {
    loadDue(localDate());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.checkout({ asOf });
      setResult(data);
      await loadDue(asOf);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  const processed = Number(result?.processed || 0);
  const dueColumns = [
    { header: "Reservation", render: (r) => <span className="mono table-strong">{r.CONFIRMATION_CODE ?? r.confirmationCode ?? r.RESERVATION_ID ?? r.reservationId}</span> },
    { header: "Guest", render: (r) => r.GUEST_NAME ?? r.guestName ?? "—" },
    { header: "Room", render: (r) => r.ROOM_NUMBER ?? r.roomNumber ?? "—" },
    { header: "Check-out", render: (r) => formatDate(r.CHECK_OUT_DATE ?? r.checkOutDate) },
    { header: "Status", render: (r) => <StatusBadge value={r.STATUS ?? r.status} /> },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Front desk · Departures"
        title="Process checkouts"
        description={
          <>
            Close out every checked-in reservation due by a chosen date. The batch runs through{" "}
            <code className="mono">sp_process_checkouts</code> and <code className="mono">pkg_hotel.process_checkouts</code>.
          </>
        }
      />

      <div className="page-stack">
        <div className="alert alert-warn" role="note">
          <Icon name="alert" size={17} />
          <div className="alert-body">
            <span className="alert-title">This is a batch operation</span>
            Every checked-in reservation due on or before the selected date is processed, not just one stay.
          </div>
        </div>

        <ErrorBanner error={error} />

        {result ? (
          <div className={`alert ${processed > 0 ? "alert-success" : "alert-info"}`} role="status">
            <Icon name={processed > 0 ? "check" : "info"} size={17} />
            <div className="alert-body">
              <span className="alert-title">
                {processed > 0 ? "Checkout complete" : "No checkouts due"}
              </span>
              Processed <strong>{processed}</strong> checkout{processed === 1 ? "" : "s"} as of {formatDate(result.asOf)}.
              {result.message ? ` ${result.message}` : ""}
            </div>
          </div>
        ) : null}

        <div className="split-layout split-layout-even">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Checkout run</div>
                <div className="card-subtitle">Preview who is due, then run the batch.</div>
              </div>
            </div>
            <form onSubmit={onSubmit}>
              <div className="field">
                <label htmlFor="asOf">Checkout due as of</label>
                <input id="asOf" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} required />
                <div className="field-hint">Reservations due on or before this date are included.</div>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  <Icon name={loading ? "clock" : "logout"} size={16} />
                  {loading ? "Processing…" : "Process checkouts"}
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => loadDue(asOf)} disabled={dueLoading}>
                  <Icon name="refresh" size={16} />
                  {dueLoading ? "Refreshing…" : "Refresh preview"}
                </button>
              </div>
            </form>
            <div className="card-header section-heading">
              <div>
                <div className="card-title">Due for checkout</div>
                <div className="card-subtitle">Checked-in reservations due by {formatDate(asOf)}.</div>
              </div>
              <div className="card-meta"><strong>{dueRows.length}</strong> due</div>
            </div>
            <ErrorBanner error={dueError} title="Could not load preview" />
            <Table
              columns={dueColumns}
              rows={dueRows}
              empty={dueLoading ? "Loading preview…" : "No checked-in reservations are due."}
              emptyIcon="logout"
              rowKey={(r) => r.RESERVATION_ID ?? r.reservationId ?? r.CONFIRMATION_CODE ?? r.confirmationCode}
            />
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">What happens on checkout</div>
                <div className="card-subtitle">Totals and room release are handled in PL/SQL</div>
              </div>
            </div>
            <ul className="callout-list">
              <li className="callout-step">
                <span className="step-num">1</span>
                <span>Every reservation with status <strong>CHECKED_IN</strong> due by the date is selected.</span>
              </li>
              <li className="callout-step">
                <span className="step-num">2</span>
                <span>Each total is computed with <strong>fn_reservation_total</strong> and stored.</span>
              </li>
              <li className="callout-step">
                <span className="step-num">3</span>
                <span>The room is released back to <strong>AVAILABLE</strong>.</span>
              </li>
              <li className="callout-step">
                <span className="step-num">4</span>
                <span>Reservation changes are recorded in <strong>audit_log</strong> by the audit trigger.</span>
              </li>
            </ul>
            <div className="callout-inline">
              Checkout is irreversible from this screen. Review the due date before running the batch.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
