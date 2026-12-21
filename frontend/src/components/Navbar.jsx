import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">CF</span>
          <span className="brand-text">
            <strong>Campus Lost &amp; Found</strong>
            <small>Student Recovery Portal</small>
          </span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
            Browse Items
          </NavLink>

          {user && (
            <>
              <NavLink to="/report" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                Report Item
              </NavLink>
              <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                My Dashboard
              </NavLink>
            </>
          )}

          {user?.role === "admin" && (
            <NavLink to="/admin/claims" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
              Admin Claims
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="user-pill" title={user.email}>
                {user.name}
                {user.role === "admin" && <span className="role-tag">Admin</span>}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link to="/auth?mode=login" className="btn btn-outline btn-sm">
                Log In
              </Link>
              <Link to="/auth?mode=register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
