import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState(initialMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const paramMode = searchParams.get("mode");
    if (paramMode === "register" || paramMode === "login") {
      setMode(paramMode);
    }
  }, [searchParams]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setSearchParams({ mode: nextMode });
  }

  function fillDemo(demoEmail, demoPassword) {
    switchMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user =
        mode === "register"
          ? await register(name, email, password)
          : await login(email, password);
      if (user.role === "admin") {
        navigate("/admin/claims");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page narrow-page">
      <div className="card auth-card">
        <div className="tabs">
          <button
            type="button"
            className={`tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Log In
          </button>
          <button
            type="button"
            className={`tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <h1>{mode === "login" ? "Welcome Back" : "Create Student Account"}</h1>
        <p className="muted">
          {mode === "login"
            ? "Sign in with your campus email to report items or submit claims."
            : "Self-registration creates a Student account for Campus Lost & Found."}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-form">
          {mode === "register" && (
            <label className="label">
              Full Name
              <input
                type="text"
                className="input"
                required
                placeholder="e.g., Ahmed Magdy"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="label">
            Campus Email
            <input
              type="email"
              className="input"
              required
              placeholder="name@campus.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="label">
            Password
            <input
              type="password"
              className="input"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting
              ? "Please wait..."
              : mode === "login"
              ? "Log In"
              : "Create Account"}
          </button>
        </form>

        <div className="demo-hint">
          <div className="demo-hint-title">Quick-fill demo accounts:</div>
          <div className="demo-btn-row">
            <button
              type="button"
              className="demo-btn"
              onClick={() => fillDemo("admin@campus.edu", "Admin1234!")}
            >
              <strong>Admin (Peter Hany)</strong>
              <span>admin@campus.edu</span>
            </button>
            <button
              type="button"
              className="demo-btn"
              onClick={() => fillDemo("ahmed@campus.edu", "Student123!")}
            >
              <strong>Student (Ahmed Magdy)</strong>
              <span>ahmed@campus.edu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
