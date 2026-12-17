import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../state/auth.state.js";
import AuthShell from "./AuthShell.jsx";
import "./auth.css";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error, logoutError, user } = useSelector(
    (state) => state.auth,
  );
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitted, setSubmitted] = useState(false);
  const isLoading = status === "loading";

  function handleChange(event) {
    setForm((currentForm) => ({
      ...currentForm,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    const result = await dispatch(loginUser(form));
    if (loginUser.fulfilled.match(result)) {
      const returnPath = location.state?.from?.pathname;
      const safeReturnPath =
        typeof returnPath === "string" &&
        returnPath.startsWith("/") &&
        !returnPath.startsWith("//")
          ? `${returnPath}${location.state.from.search || ""}${location.state.from.hash || ""}`
          : "/home";
      navigate(safeReturnPath, { replace: true });
    }
  }

  return (
    <AuthShell>
      <div className="auth-heading">
        <span className="auth-eyebrow">WELCOME BACK</span>
        <h2 id="login-heading">Good to have you back.</h2>
        <p>Sign in to pick up where your curiosity left off.</p>
      </div>

      {error && (
        <div className="auth-message auth-message-error" role="alert">
          {error}
        </div>
      )}

      {logoutError && (
        <div className="auth-message auth-message-error" role="alert">
          You were signed out on this device, but the server could not confirm
          logout. Please sign in again or refresh your session.
        </div>
      )}

      {submitted && status === "succeeded" && user && (
        <div className="auth-message auth-message-success" role="status">
          You’re signed in. Your workspace is ready.
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Email address</span>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </label>

        <label className="auth-field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Enter your password"
            autoComplete="current-password"
            minLength={8}
            maxLength={128}
            required
          />
        </label>

        <button className="auth-submit" type="submit" disabled={isLoading}>
          <span>{isLoading ? "Signing in..." : "Sign in"}</span>
          {!isLoading && (
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M4.25 10h11.5m-4.5-4.5 4.5 4.5-4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </form>

      <p className="auth-switch">
        New to folio? <Link to="/register">Create an account</Link>
      </p>
    </AuthShell>
  );
}