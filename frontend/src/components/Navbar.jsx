import { NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-dot" />
          Smart Cafe
        </NavLink>
        <nav className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Table QRs
          </NavLink>
          <NavLink
            to="/menu?table=T1"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Customer Menu
          </NavLink>
          <NavLink
            to="/staff"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Staff Kitchen
          </NavLink>
          <NavLink
            to="/admin"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Menu Admin
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
