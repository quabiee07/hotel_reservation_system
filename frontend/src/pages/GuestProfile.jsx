import { useState } from "react";
import { api, formatDate, formatMoney } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import Table from "../components/Table.jsx";
import Badge from "../components/Badge.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Icon from "../components/Icons.jsx";

function guestId(guest) {
  return guest?.GUEST_ID ?? guest?.guestId;
}

function guestName(guest) {
  const name = `${guest?.FIRST_NAME ?? guest?.firstName ?? ""} ${guest?.LAST_NAME ?? guest?.lastName ?? ""}`.trim();
  return name || "Unnamed guest";
}

function initials(guest) {
  return guestName(guest)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function guestEmail(guest) {
  return guest?.EMAIL ?? guest?.email ?? "—";
}

function guestTier(guest) {
  return guest?.LOYALTY_TIER ?? guest?.loyaltyTier ?? "NONE";
}

function reservationTotal(reservation) {
  const value = reservation?.TOTAL ?? reservation?.total ?? reservation?.TOTAL_AMOUNT ?? reservation?.totalAmount;
  const n = Number(value);
  return Number.isNaN(n) ? 0 : n;
}

export default function GuestProfile() {
  const [query, setQuery] = useState("");
  const [guests, setGuests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detailError, setDetailError] = useState(null);
  const [searched, setSearched] = useState(false);

  async function onSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSelected(null);
    try {
      const data = await api.listGuests(query);
      setGuests(Array.isArray(data) ? data : data?.guests || []);
      setSearched(true);
    } catch (err) {
      setError(err);
      setGuests([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  async function openGuest(id) {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const data = await api.getGuest(id);
      setSelected(data);
    } catch (err) {
      setDetailError(err);
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  }

  const resCols = [
    {
      header: "Reservation",
      render: (r) => (
        <span className="mono table-strong">
          {r.CONFIRMATION_CODE ?? r.confirmationCode ?? r.RESERVATION_ID ?? r.reservationId}
        </span>
      ),
    },
    { header: "Room", render: (r) => r.ROOM_NUMBER ?? r.roomNumber ?? r.ROOM_ID ?? r.roomId ?? "—" },
    { header: "Check-in", render: (r) => formatDate(r.CHECK_IN_DATE ?? r.checkInDate) },
    { header: "Check-out", render: (r) => formatDate(r.CHECK_OUT_DATE ?? r.checkOutDate) },
    {
      header: "Status",
      render: (r) => <StatusBadge value={r.STATUS ?? r.status} />,
    },
    {
      header: "Total",
      align: "right",
      render: (r) => formatMoney(r.TOTAL ?? r.total ?? r.TOTAL_AMOUNT ?? r.totalAmount),
    },
  ];

  const reservations = Array.isArray(selected?.reservations)
    ? selected.reservations
    : Array.isArray(selected?.RESERVATIONS)
      ? selected.RESERVATIONS
      : [];
  const totalSpend = reservations.reduce((sum, reservation) => {
    const status = String(reservation.STATUS ?? reservation.status ?? "").toUpperCase();
    return status === "CANCELLED" ? sum : sum + reservationTotal(reservation);
  }, 0);

  let directoryBody;
  if (loading) {
    directoryBody = (
      <div className="empty-state">
        <div className="empty-state-icon"><Icon name="clock" size={20} /></div>
        <div className="empty-state-title">Searching guests…</div>
      </div>
    );
  } else if (guests.length === 0) {
    directoryBody = (
      <div className="empty-state">
        <div className="empty-state-icon"><Icon name="users" size={20} /></div>
        <div className="empty-state-title">{searched ? "No guests found" : "No guests loaded"}</div>
        <div className="empty-state-text">
          {searched ? "Try a different name, email, or phone number." : "Search the directory to list guests."}
        </div>
      </div>
    );
  } else {
    directoryBody = (
      <div className="guest-list">
        {guests.map((guest) => {
          const id = guestId(guest);
          const active = guestId(selected) === id;
          return (
            <button
              key={id}
              type="button"
              className={`guest-row${active ? " active" : ""}`}
              onClick={() => openGuest(id)}
              aria-label={`View ${guestName(guest)}`}
            >
              <span className="avatar avatar-sm" aria-hidden="true">{initials(guest)}</span>
              <span className="guest-row-main">
                <span className="guest-row-name">{guestName(guest)}</span>
                <span className="guest-row-meta">{guestEmail(guest)}</span>
              </span>
              <StatusBadge value={guestTier(guest)} dot={false} />
              <Icon name="chevronRight" size={16} />
            </button>
          );
        })}
      </div>
    );
  }

  let profileBody;
  if (detailLoading) {
    profileBody = (
      <div className="empty-state">
        <div className="empty-state-icon"><Icon name="clock" size={20} /></div>
        <div className="empty-state-title">Loading profile…</div>
      </div>
    );
  } else if (detailError) {
    profileBody = <ErrorBanner error={detailError} title="Could not load profile" />;
  } else if (!selected) {
    profileBody = (
      <div className="empty-state">
        <div className="empty-state-icon"><Icon name="user" size={20} /></div>
        <div className="empty-state-title">No guest selected</div>
        <div className="empty-state-text">
          Choose a guest from the directory to see contact details and reservation history.
        </div>
      </div>
    );
  } else {
    profileBody = (
      <>
        <div className="profile-head">
          <div className="avatar" aria-hidden="true">{initials(selected)}</div>
          <div className="profile-identity">
            <div className="profile-name">{guestName(selected)}</div>
            <div className="profile-sub truncate">{guestEmail(selected)}</div>
            <div className="profile-badges">
              <Badge tone="neutral">Guest</Badge>
              <StatusBadge value={guestTier(selected)} dot={false} />
            </div>
          </div>
        </div>

        <dl className="kv">
          <dt>Phone</dt>
          <dd>{selected.PHONE ?? selected.phone ?? "—"}</dd>
          <dt>Member since</dt>
          <dd>{formatDate(selected.CREATED_AT ?? selected.createdAt)}</dd>
        </dl>

        <div className="stat-row stat-row-2">
          <div className="stat">
            <div className="stat-label">Reservations</div>
            <div className="stat-value">{reservations.length}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Total spend</div>
            <div className="stat-value">{formatMoney(totalSpend)}</div>
          </div>
        </div>

        <div className="card-header section-heading">
          <div>
            <div className="card-title">Reservation history</div>
            <div className="card-subtitle">Totals come from fn_reservation_total.</div>
          </div>
        </div>
        <Table
          columns={resCols}
          rows={reservations}
          empty="No reservations for this guest."
          emptyIcon="calendar"
          rowKey={(r) => r.RESERVATION_ID ?? r.reservationId ?? r.CONFIRMATION_CODE ?? r.confirmationCode}
        />
      </>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Front desk · Directory"
        title="Guests"
        description={
          <>
            Look up guests and review their reservation history. Totals are calculated by{" "}
            <code className="mono">fn_reservation_total</code>.
          </>
        }
      />

      <div className="page-stack">
        <div className="card">
          <form className="search-form" onSubmit={onSearch}>
            <div className="form-grid form-grid-search">
              <div className="field">
                <label htmlFor="q">Search guests</label>
                <input
                  id="q"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name, email, or phone"
                />
              </div>
              <div className="form-submit">
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  <Icon name="search" size={16} />
                  {loading ? "Searching…" : "Search"}
                </button>
              </div>
            </div>
          </form>
        </div>

        <ErrorBanner error={error} />

        <div className="split-layout">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Directory</div>
                <div className="card-subtitle">
                  {searched ? `${guests.length} guest${guests.length === 1 ? "" : "s"}` : "Search all guests or leave blank"}
                </div>
              </div>
            </div>
            {directoryBody}
          </div>

          <div className="card sticky-aside">
            <div className="card-header">
              <div>
                <div className="card-title">Guest profile</div>
                <div className="card-subtitle">Contact details and stay history</div>
              </div>
            </div>
            {profileBody}
          </div>
        </div>
      </div>
    </div>
  );
}
