import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Nav from "./components/Nav.jsx";
import Icon from "./components/Icons.jsx";
import { api } from "./api.js";
import Availability from "./pages/Availability.jsx";
import NewBooking from "./pages/NewBooking.jsx";
import Arrivals from "./pages/Arrivals.jsx";
import GuestProfile from "./pages/GuestProfile.jsx";
import Checkout from "./pages/Checkout.jsx";
import AuditLog from "./pages/AuditLog.jsx";

export default function App() {
  const [db, setDb] = useState({ state: "checking" });

  useEffect(() => {
    let alive = true;
    api
      .health()
      .then((h) => alive && setDb({ state: h.db, reason: h.reason }))
      .catch((err) => alive && setDb({ state: "unavailable", reason: err.message }));
    return () => {
      alive = false;
    };
  }, []);

  let banner = null;
  if (db.state === "disabled") {
    banner = (
      <div className="alert alert-warn" role="status">
        <Icon name="info" size={17} />
        <div className="alert-body">
          <span className="alert-title">Database access is disabled</span>
          Set <span className="mono">DB_DISABLED=false</span> in <span className="mono">api/.env</span> to enable live
          booking data.
        </div>
      </div>
    );
  } else if (db.state === "unavailable") {
    banner = (
      <div className="alert alert-error" role="alert">
        <Icon name="alert" size={17} />
        <div className="alert-body">
          <span className="alert-title">Database unavailable</span>
          {db.reason || "Check the Oracle connection in api/.env."} Booking, checkout and audit actions need Oracle
          running with the PL/SQL package compiled.
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <Nav db={db} />
      <div className="app-main">
        <main className="main">
          <div className="main-content">
            {banner}
            <Routes>
              <Route path="/" element={<Navigate to="/availability" replace />} />
              <Route path="/availability" element={<Availability />} />
              <Route path="/bookings/new" element={<NewBooking />} />
              <Route path="/arrivals" element={<Arrivals />} />
              <Route path="/guests" element={<GuestProfile />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/audit" element={<AuditLog />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}
