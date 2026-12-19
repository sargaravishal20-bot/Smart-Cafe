import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearStaffKey, getStaffKey } from "../api/api";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const isStaffArea =
    location.pathname.startsWith("/staff") || location.pathname.startsWith("/admin");

  function handleLockPortal() {
    clearStaffKey();
    navigate("/");
    window.location.reload();
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand" aria-label="Smart Cafe Home">
          <span className="brand-top">
            SMART
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="currentColor"
              style={{ marginLeft: 3 }}
            >
              <path d="M9 2c-1.5 2.5 1.5 4 0 7 2-1.8 2.5-4.3 0-7zm6 1c-1.5 2.5 1.5 4 0 7 2-1.8 2.5-4.3 0-7z" />
            </svg>
          </span>
          <span className="brand-bottom">CAFE</span>
        </NavLink>

        {/* Separate navigation: Customer view vs Staff/Admin portal */}
        {isStaffArea ? (
          <nav className="nav-pill-bar">
            <NavLink
              to="/staff"
              className={({ isActive }) => `nav-pill-link ${isActive ? "active" : ""}`}
            >
              KITCHEN
            </NavLink>
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-pill-link ${isActive ? "active" : ""}`}
            >
              MENU ADMIN
            </NavLink>
            <NavLink to="/" className="nav-pill-link">
              CUSTOMER VIEW
            </NavLink>
          </nav>
        ) : (
          <nav className="nav-pill-bar">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-pill-link ${isActive ? "active" : ""}`}
            >
              HOME
            </NavLink>
            <NavLink
              to="/menu?table=T1"
              className={({ isActive }) => `nav-pill-link ${isActive ? "active" : ""}`}
            >
              MENU
            </NavLink>
          </nav>
        )}

        <div className="nav-icons">
          {isStaffArea ? (
            getStaffKey() && (
              <button className="btn btn-accent btn-sm" onClick={handleLockPortal}>
                Lock Portal
              </button>
            )
          ) : (
            <>
              <button
                className="icon-btn"
                title="Search Menu"
                onClick={() => navigate("/menu?table=T1")}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <circle cx="11" cy="11" r="7" />
                  <line x1="16.5" y1="16.5" x2="21" y2="21" />
                </svg>
              </button>
              <button
                className="icon-btn"
                title="Open Cart"
                onClick={() => navigate("/menu?table=T1&cart=open")}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M6 8h12l-1 12H7L6 8z" />
                  <path d="M9 8V6a3 3 0 0 1 6 0v2" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
