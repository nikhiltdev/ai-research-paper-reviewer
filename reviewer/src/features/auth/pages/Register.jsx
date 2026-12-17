import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { registerUser } from "../state/auth.state.js";
import AuthShell from "./AuthShell.jsx";
import "./auth.css";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error, user } = useSelector((state) => state.auth);
  const [form, setForm] = useState({
    fullname: "",
    email: "",
    password: "",
  });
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
    const result = await dispatch(registerUser(form));
    if (registerUser.fulfilled.match(result)) {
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
        <span className="auth-eyebrow">YOUR NEXT CHAPTER</span>
        <h2 id="register-heading">A fresh perspective starts here.</h2>
        <p>Create your account and make your research time count.</p>
      </div>

      {error && (
        <div className="auth-message auth-message-error" role="alert">
          {error}
        </div>
      )}

      {submitted && status === "succeeded" && user && (
        <div className="auth-message auth-message-success" role="status">
          Your account is ready. Welcome to folio.
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Full name</span>
          <input
            type="text"
            name="fullname"
            value={form.fullname}
            onChange={handleChange}
            placeholder="Your name"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
          />
        </label>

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
            placeholder="Create a password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
          />
        </label>

        <button className="auth-submit" type="submit" disabled={isLoading}>
          <span>{isLoading ? "Creating your account..." : "Create account"}</span>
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
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}