import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, formatMoney, localDate, nightsBetween } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Icon from "../components/Icons.jsx";

function defaultForm() {
  return {
    guestId: "",
    roomId: "",
    checkIn: localDate(),
    checkOut: localDate(1),
    adults: 1,
    children: 0,
  };
}

function guestLabel(g) {
  const name = `${g.firstName ?? g.FIRST_NAME ?? ""} ${g.lastName ?? g.LAST_NAME ?? ""}`.trim() || "Guest";
  const email = g.email ?? g.EMAIL ?? "";
  const id = g.guestId ?? g.GUEST_ID;
  return `${name}${email ? ` · ${email}` : ""} (#${id})`;
}

function roomLabel(r) {
  const number = r.roomNumber ?? r.ROOM_NUMBER ?? r.roomId ?? r.ROOM_ID;
  const type = r.typeName ?? r.TYPE_NAME ?? "Room";
  const rate = r.baseRate ?? r.BASE_RATE;
  const occ = r.maxOccupancy ?? r.MAX_OCCUPANCY;
  return `Room ${number} · ${type}${occ ? ` · sleeps ${occ}` : ""}${rate != null ? ` · ${formatMoney(rate)}` : ""}`;
}

export default function NewBooking() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => {
    const base = defaultForm();
    return {
      ...base,
      guestId: searchParams.get("guestId") || base.guestId,
      roomId: searchParams.get("roomId") || base.roomId,
      checkIn: searchParams.get("checkIn") || base.checkIn,
      checkOut: searchParams.get("checkOut") || base.checkOut,
      adults: searchParams.get("adults") || base.adults,
      children: searchParams.get("children") || base.children,
    };
  });
  const [guestQuery, setGuestQuery] = useState("");
  const [roomQuery, setRoomQuery] = useState("");
  const [guests, setGuests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [optionsError, setOptionsError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let alive = true;
    async function loadOptions() {
      setOptionsLoading(true);
      setOptionsError(null);
      try {
        const [guestData, roomData] = await Promise.all([api.listGuests(""), api.listRooms("")]);
        if (!alive) return;
        setGuests(Array.isArray(guestData) ? guestData : guestData?.guests || []);
        setRooms(Array.isArray(roomData) ? roomData : roomData?.rooms || []);
      } catch (err) {
        if (alive) setOptionsError(err);
      } finally {
        if (alive) setOptionsLoading(false);
      }
    }
    loadOptions();
    return () => {
      alive = false;
    };
  }, []);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const nights = nightsBetween(form.checkIn, form.checkOut);
  const partySize = Number(form.adults || 0) + Number(form.children || 0);

  const selectedGuest = guests.find((g) => String(g.guestId ?? g.GUEST_ID) === String(form.guestId));
  const selectedRoom = rooms.find((r) => String(r.roomId ?? r.ROOM_ID) === String(form.roomId));
  const prefilledRoom = searchParams.get("roomNumber");
  const prefilledType = searchParams.get("roomType");

  const filteredGuests = useMemo(() => {
    const q = guestQuery.trim().toLowerCase();
    const list = q ? guests.filter((g) => guestLabel(g).toLowerCase().includes(q)) : guests;
    if (selectedGuest && !list.some((g) => String(g.guestId ?? g.GUEST_ID) === String(form.guestId))) {
      return [selectedGuest, ...list];
    }
    return list;
  }, [guests, guestQuery, selectedGuest, form.guestId]);

  const filteredRooms = useMemo(() => {
    const q = roomQuery.trim().toLowerCase();
    const list = q ? rooms.filter((r) => roomLabel(r).toLowerCase().includes(q)) : rooms;
    if (selectedRoom && !list.some((r) => String(r.roomId ?? r.ROOM_ID) === String(form.roomId))) {
      return [selectedRoom, ...list];
    }
    return list;
  }, [rooms, roomQuery, selectedRoom, form.roomId]);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.createBooking({
        ...form,
        guestId: Number(form.guestId),
        roomId: Number(form.roomId),
        adults: Number(form.adults),
        children: Number(form.children),
      });
      setResult(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Front desk · Reservations"
        title="Create a reservation"
        description={
          <>
            Submit a booking through <code className="mono">sp_book_reservation</code>. Guest, date, capacity, and
            overlap rules are enforced in the database.
          </>
        }
        actions={
          <Link className="btn btn-secondary" to="/availability">
            <Icon name="calendar" size={16} />
            Check availability
          </Link>
        }
      />

      <div className="page-stack">
        <ErrorBanner error={error} />

        {result ? (
          <div className="success-panel" role="status">
            <div className="success-icon">
              <Icon name="check" size={18} />
            </div>
            <div className="success-body">
              <div className="success-title">Reservation created</div>
              <div className="success-text">
                The database accepted the booking and checked availability for the full stay.
              </div>
              <div className="confirmation">
                <span className="confirmation-code">{result.confirmationCode || `#${result.reservationId}`}</span>
                {result.reservationId ? (
                  <span className="confirmation-id">Reservation {result.reservationId}</span>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <div className="split-layout">
          <div className="card">
            <form onSubmit={onSubmit}>
              <div className="form-section">
                <div className="form-section-head">
                  <div className="form-section-title">Guest & room</div>
                  <div className="form-section-desc">
                    Choose from the directory, or keep a prefilled room from availability.
                    {optionsLoading ? " Loading options…" : ""}
                  </div>
                </div>
                <ErrorBanner error={optionsError} title="Could not load options" />
                <div className="form-grid form-grid-2">
                  <div className="field">
                    <label htmlFor="guestQuery">Find guest</label>
                    <input
                      id="guestQuery"
                      value={guestQuery}
                      onChange={(e) => setGuestQuery(e.target.value)}
                      placeholder="Search by name or email"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="guestId">Guest</label>
                    <select id="guestId" name="guestId" value={form.guestId} onChange={onChange} required>
                      <option value="">Select a guest…</option>
                      {filteredGuests.map((g) => {
                        const id = g.guestId ?? g.GUEST_ID;
                        return (
                          <option key={id} value={id}>
                            {guestLabel(g)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="roomQuery">Find room</label>
                    <input
                      id="roomQuery"
                      value={roomQuery}
                      onChange={(e) => setRoomQuery(e.target.value)}
                      placeholder="Search by room or type"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="roomId">Room</label>
                    <select id="roomId" name="roomId" value={form.roomId} onChange={onChange} required>
                      <option value="">Select a room…</option>
                      {filteredRooms.map((r) => {
                        const id = r.roomId ?? r.ROOM_ID;
                        return (
                          <option key={id} value={id}>
                            {roomLabel(r)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
                {prefilledRoom ? (
                  <div className="meta-line form-summary">
                    <strong>Prefilled from availability</strong>
                    <span className="meta-sep" />
                    <span>Room {prefilledRoom}{prefilledType ? ` · ${prefilledType}` : ""}</span>
                  </div>
                ) : null}
              </div>

              <div className="form-section">
                <div className="form-section-head">
                  <div className="form-section-title">Stay details</div>
                  <div className="form-section-desc">Check-out must be after check-in, and the party must fit the room type.</div>
                </div>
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
                    <input id="adults" name="adults" type="number" min="1" value={form.adults} onChange={onChange} required />
                  </div>
                  <div className="field">
                    <label htmlFor="children">Children</label>
                    <input id="children" name="children" type="number" min="0" value={form.children} onChange={onChange} />
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  <Icon name={loading ? "clock" : "arrowRight"} size={16} />
                  {loading ? "Submitting…" : "Create reservation"}
                </button>
                <span className="form-hint">Any failed rule rejects the booking and returns an Oracle error.</span>
              </div>
            </form>
          </div>

          <aside className="card sticky-aside">
            <div className="card-header">
              <div>
                <div className="card-title">Stay summary</div>
                <div className="card-subtitle">Calculated here; validated in Oracle.</div>
              </div>
            </div>
            <div className="stat-row stat-row-2">
              <div className="stat">
                <div className="stat-label">Nights</div>
                <div className="stat-value">{nights || "—"}</div>
              </div>
              <div className="stat">
                <div className="stat-label">Guests</div>
                <div className="stat-value">{partySize || "—"}</div>
              </div>
            </div>
            <dl className="kv" style={{ marginTop: 18 }}>
              <dt>Guest</dt>
              <dd>{selectedGuest ? guestLabel(selectedGuest) : "Select a guest"}</dd>
              <dt>Room</dt>
              <dd>{selectedRoom ? roomLabel(selectedRoom) : prefilledRoom ? `Room ${prefilledRoom}${prefilledType ? ` · ${prefilledType}` : ""}` : "Select a room"}</dd>
            </dl>
            <div className="callout callout-spaced">
              <div className="callout-title">
                <Icon name="database" size={16} />
                Database-enforced rules
              </div>
              <ul className="callout-list">
                <li className="callout-step">
                  <span className="step-num">1</span>
                  <span><strong>Guest and room exist.</strong> Foreign keys reject unknown IDs.</span>
                </li>
                <li className="callout-step">
                  <span className="step-num">2</span>
                  <span><strong>Dates are valid.</strong> Check-in cannot be in the past and check-out must be later.</span>
                </li>
                <li className="callout-step">
                  <span className="step-num">3</span>
                  <span><strong>Capacity fits.</strong> The party cannot exceed the room type&apos;s max occupancy.</span>
                </li>
                <li className="callout-step">
                  <span className="step-num">4</span>
                  <span><strong>No overlap.</strong> The trigger blocks stays that conflict with another reservation.</span>
                </li>
              </ul>
              <div className="callout-inline">
                This screen only collects input. PL/SQL makes the final decision and raises an error if any rule fails.
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
