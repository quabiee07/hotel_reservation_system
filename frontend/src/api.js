const BASE = (import.meta.env.VITE_API_BASE || "/api").replace(/\/+$/, "");

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(data?.error || data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request("/health"),
  getAvailability: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/availability?${qs}`);
  },
  createBooking: (payload) =>
    request("/bookings", { method: "POST", body: JSON.stringify(payload) }),
  getArrivals: (asOf) =>
    request(`/bookings/arrivals${asOf ? `?asOf=${encodeURIComponent(asOf)}` : ""}`),
  checkInBooking: (id) => request(`/bookings/${id}/check-in`, { method: "POST" }),
  cancelBooking: (id) => request(`/bookings/${id}`, { method: "DELETE" }),
  listGuests: (q = "") => request(`/guests?q=${encodeURIComponent(q)}`),
  getGuest: (id) => request(`/guests/${id}`),
  listRooms: (q = "") => request(`/rooms?q=${encodeURIComponent(q)}`),
  getCheckoutDue: (asOf) => request(`/checkout/due?asOf=${encodeURIComponent(asOf)}`),
  checkout: (payload) =>
    request("/checkout", { method: "POST", body: JSON.stringify(payload) }),
  getAudit: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null))
    ).toString();
    return request(`/audit${qs ? `?${qs}` : ""}`);
  },
};

export function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const nights = Math.round((end - start) / 86400000);
  return nights > 0 ? nights : 0;
}

function toDate(value) {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value) {
  const d = toDate(value);
  if (!d) return value ? String(value) : "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value) {
  const d = toDate(value);
  if (!d) return value ? String(value) : "—";
  return d.toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function formatMoney(value) {
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}
