import { useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, formatMoney, localDate, nightsBetween } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import Table from "../components/Table.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Icon from "../components/Icons.jsx";

export default function Availability() {
  const [form, setForm] = useState({ checkIn: localDate(), checkOut: localDate(1), adults: 2, children: 0 });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const nights = nightsBetween(form.checkIn, form.checkOut);

  function bookingLink(room) {
    const params = new URLSearchParams({
      roomId: String(room.ROOM_ID ?? room.roomId ?? ""),
      roomNumber: String(room.ROOM_NUMBER ?? room.roomNumber ?? ""),
      roomType: String(room.TYPE_NAME ?? room.typeName ?? ""),
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      adults: String(form.adults),
      children: String(form.children),
    });
    return `/bookings/new?${params.toString()}`;
  }

  async function onSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAvailability(form);
      setRows(Array.isArray(data) ? data : data?.rooms || []);
      setSearched(true);
    } catch (err) {
      setError(err);
      setRows([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  const columns = [
    {
      header: "Room",
      key: "ROOM_NUMBER",
      render: (r) => <span className="mono table-strong">{r.ROOM_NUMBER ?? r.roomNumber ?? "—"}</span>,
    },
    { header: "Type", key: "TYPE_NAME", render: (r) => r.TYPE_NAME ?? r.typeName ?? "—" },
    { header: "Floor", key: "FLOOR", render: (r) => r.FLOOR ?? r.floor ?? "—" },
    { header: "Max occ.", key: "MAX_OCCUPANCY", align: "right", render: (r) => r.MAX_OCCUPANCY ?? r.maxOccupancy ?? "—" },
    {
      header: "Base rate",
      key: "BASE_RATE",
      align: "right",
      render: (r) => formatMoney(r.BASE_RATE ?? r.baseRate),
    },
    {
      header: "Status",
      key: "STATUS",
      render: (r) => <StatusBadge value={r.STATUS ?? r.status} />,
    },
    {
      header: "",
      align: "right",
      render: (r) => (
        <Link className="btn btn-secondary btn-sm" to={bookingLink(r)}>
          Book
          <Icon name="arrowRight" size={14} />
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Front desk · Rooms"
        title="Find a room"
        description={
          <>
            Check live room availability for any date range. Results are returned by{" "}
            <code className="mono">pkg_hotel.get_available_rooms</code>, so the list already accounts for existing
            reservations.
          </>
        }
        actions={
          <Link className="btn btn-secondary" to="/bookings/new">
            <Icon name="plus" size={16} />
            New booking
          </Link>
        }
      />

      <div className="page-stack">
        <div className="card">
          <form className="search-form" onSubmit={onSearch}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="checkIn">Check-in</label>
                <input id="checkIn" name="checkIn" type="date" value={form.checkIn} onChange={onChange} required />
              </div>
              <div className="field">
                <label htmlFor="checkOut">Check-out</label>
                <input id="checkOut" name="checkOut" type="date" value={form.checkOut} onChange={onChange} required />
              </div>
              <div className="field">
                <label htmlFor="adults">Adults</label>
                <input id="adults" name="adults" type="number" min="1" value={form.adults} onChange={onChange} />
              </div>
              <div className="field">
                <label htmlFor="children">Children</label>
                <input id="children" name="children" type="number" min="0" value={form.children} onChange={onChange} />
              </div>
              <div className="form-submit">
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  <Icon name="search" size={16} />
                  {loading ? "Searching…" : "Search rooms"}
                </button>
              </div>
            </div>
            <div className="meta-line form-summary">
              <strong>{nights || 0} night{nights === 1 ? "" : "s"}</strong>
              <span className="meta-sep" />
              <span>{form.adults} adult{Number(form.adults) === 1 ? "" : "s"}</span>
              <span className="meta-sep" />
              <span>{form.children} child{Number(form.children) === 1 ? "" : "ren"}</span>
            </div>
          </form>
        </div>

        <ErrorBanner error={error} />

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Available rooms</div>
              <div className="card-subtitle">
                {searched
                  ? `${formatDate(form.checkIn)} – ${formatDate(form.checkOut)} · ${nights} night${nights === 1 ? "" : "s"}`
                  : "Choose dates to check live availability."}
              </div>
            </div>
            {searched && !error ? (
              <div className="card-meta">
                <strong>{rows.length}</strong> room{rows.length === 1 ? "" : "s"} found
              </div>
            ) : null}
          </div>
          <Table
            columns={columns}
            rows={rows}
            empty={searched ? "No rooms are available for the selected dates." : "Run a search to see available rooms."}
            emptyIcon="bed"
            rowKey={(r) => r.ROOM_ID ?? r.roomId ?? r.ROOM_NUMBER ?? r.roomNumber}
          />
        </div>
      </div>
    </div>
  );
}
