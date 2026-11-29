import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

export default function Nav() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const name = localStorage.getItem("userName");

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    navigate("/login");
  }

  const on = (path) => location.pathname === path ? " active" : "";

  return (
    <nav className="navbar">
      <Link className="brand" to={token ? "/readings" : "/login"}>
        <span className="brand-mark">S</span>
        <span className="brand-name">Swee<b>ty</b></span>
      </Link>

      {token ? (
        <div className="nav-links">
          <Link className={"nav-link" + on("/readings")} to="/readings">Readings</Link>
          <Link className={"nav-link" + on("/reports")} to="/reports">Reports</Link>
          <span className="nav-name">{name}</span>
          <button className="btn btn-sm" onClick={logout}>Logout</button>
        </div>
      ) : (
        <div className="nav-links">
          <Link className={"nav-link" + on("/login")} to="/login">Login</Link>
          <Link className={"nav-link" + on("/register")} to="/register">Register</Link>
        </div>
      )}
    </nav>
  );
}
