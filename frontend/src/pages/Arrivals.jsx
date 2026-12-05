import { useEffect, useState } from "react";
import { api, formatDate } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import Table from "../components/Table.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Icon from "../components/Icons.jsx";

export default function Arrivals() {
  const [arrivals, setArrivals] = useState([]);
  const [asOf, setAsOf] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [checkingInId, setCheckingInId] = useState(null);
  const [checkedIn, setCheckedIn] = useState(null);

  async function loadArrivals() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getArrivals();
      setArrivals(Array.isArray(data?.arrivals) ? data.arrivals : []);
      setAsOf(data?.asOf || "");
    } catch (err) {
      setError(err);
      setArrivals([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadArrivals();
  }, []);

  async function onCheckIn(row) {
    const id = row.reservationId ?? row.RESERVATION_ID;
    setCheckingInId(id);
    setActionError(null);
    setCheckedIn(null);
    try {
      await api.checkInBooking(id);
      setCheckedIn(row);
      await loadArrivals();
    } catch (err) {
      setActionError(err);
    } finally {
      setCheckingInId(null);
    }
  }

  const columns = [
    {
      header: "Reservation",
      render: (r) => (
        <span className="mono table-strong">
          {r.confirmationCode ?? r.CONFIRMATION_CODE ?? r.reservationId ?? r.RESERVATION_ID}
        </span>
      ),
    },
    { header: "Guest", render: (r) => r.guestName ?? r.GUEST_NAME ?? "—" },
    { header: "Room", render: (r) => r.roomNumber ?? r.ROOM_NUMBER ?? "—" },
    { header: "Arrival", render: (r) => formatDate(r.checkInDate ?? r.CHECK_IN_DATE) },
    { header: "Departure", render: (r) => formatDate(r.checkOutDate ?? r.CHECK_OUT_DATE) },
    {
      header: "Room status",
      render: (r) => <StatusBadge value={r.roomStatus ?? r.ROOM_STATUS} />,
    },
    {
      header: "",
      align: "right",
      render: (r) => {
        const id = r.reservationId ?? r.RESERVATION_ID;
        const roomStatus = String(r.roomStatus ?? r.ROOM_STATUS ?? "").toUpperCase();
        const blocked = roomStatus && roomStatus !== "AVAILABLE";
        const busy = checkingInId === id;

        return (
          <button
            className="btn btn-primary btn-sm"
            type="button"
            disabled={busy || blocked}
            title={blocked ? `Room is ${roomStatus.toLowerCase()}` : undefined}
            onClick={() => onCheckIn(r)}
          >
            <Icon name={busy ? "clock" : "key"} size={14} />
            {blocked ? "Unavailable" : busy ? "Checking in…" : "Check in"}
          </button>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Front desk · Arrivals"
        title="Check in guests"
        description={
          <>
            Move due reservations from <strong>BOOKED</strong> to <strong>CHECKED_IN</strong> and occupy their room
            through <code className="mono">sp_check_in_reservation</code>.
          </>
        }
        actions={
          <button className="btn btn-secondary" type="button" onClick={loadArrivals} disabled={loading}>
            <Icon name="refresh" size={16} />
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        }
      />

      <div className="page-stack">
        <div className="alert alert-info" role="note">
          <Icon name="info" size={17} />
          <div className="alert-body">
            <span className="alert-title">Only due arrivals can check in</span>
            This list shows BOOKED reservations with an arrival date on or before {asOf ? formatDate(asOf) : "today"}. Future
            arrivals appear once they are due.
          </div>
        </div>

        <ErrorBanner error={error} title="Could not load arrivals" />
        <ErrorBanner error={actionError} title="Could not check in guest" />

        {checkedIn ? (
          <div className="alert alert-success" role="status">
            <Icon name="check" size={17} />
            <div className="alert-body">
              <span className="alert-title">Guest checked in</span>
              {checkedIn.guestName ?? checkedIn.GUEST_NAME} is now checked into room{" "}
              {checkedIn.roomNumber ?? checkedIn.ROOM_NUMBER}.
            </div>
          </div>
        ) : null}

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Due arrivals</div>
              <div className="card-subtitle">Check in a guest, then process the room at departure.</div>
            </div>
            <div className="card-meta">
              <strong>{arrivals.length}</strong> due
            </div>
          </div>
          <Table
            columns={columns}
            rows={arrivals}
            empty={loading ? "Loading arrivals…" : "No due arrivals."}
            emptyIcon="key"
            rowKey={(r) => r.reservationId ?? r.RESERVATION_ID ?? r.confirmationCode ?? r.CONFIRMATION_CODE}
          />
        </div>
      </div>
    </div>
  );
}
