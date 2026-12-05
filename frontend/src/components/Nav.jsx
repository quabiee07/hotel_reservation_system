import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import Icon from "./Icons.jsx";

const links = [
  { to: "/availability", label: "Availability", icon: "calendar" },
  { to: "/bookings/new", label: "New booking", icon: "plus" },
  { to: "/arrivals", label: "Arrivals", icon: "key" },
  { to: "/guests", label: "Guests", icon: "users" },
  { to: "/checkout", label: "Checkout", icon: "logout" },
  { to: "/audit", label: "Audit log", icon: "list" },
];

function getStatus(db) {
  switch (db?.state) {
    case "connected":
      return { tone: "ok", label: "Oracle connected", meta: "ORACLE1PDB1 · Live" };
    case "disabled":
      return { tone: "warn", label: "Database disabled", meta: "DB_DISABLED=true", title: "Set DB_DISABLED=false in api/.env to enable live data." };
    case "unavailable":
      return { tone: "bad", label: "Database unavailable", meta: "Connection failed", title: db.reason || "Check the Oracle connection in api/.env." };
    default:
      return { tone: "warn", label: "Checking Oracle…", meta: "Connecting", title: "Checking the database connection." };
  }
}

export default function Nav({ db }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const status = getStatus(db);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <header className="mobile-bar">
        <div className="mobile-brand">
          <span className="brand-mark" aria-hidden="true">FD</span>
          <span className="brand-name">Front Desk</span>
        </div>
        <button
          className="mobile-menu-btn"
          type="button"
          aria-label="Open navigation"
          aria-expanded={open}
          aria-controls="primary-sidebar"
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" size={20} />
        </button>
      </header>

      {open ? <button className="mobile-overlay" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}

      <aside id="primary-sidebar" className={`sidebar${open ? " open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">FD</span>
          <div>
            <div className="brand-name">Front Desk</div>
            <div className="brand-tag">Hotel reservation system</div>
          </div>
          <button className="sidebar-close" type="button" aria-label="Close navigation" onClick={() => setOpen(false)}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <div className="nav-label">Workspace</div>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              <Icon name={link.icon} size={17} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="db-status" title={status.title}>
            <div className="db-status-line">
              <span className={`db-dot ${status.tone}`} aria-hidden="true" />
              <span>{status.label}</span>
            </div>
            <div className="db-meta">{status.meta}</div>
          </div>
        </div>
      </aside>
    </>
  );
}
