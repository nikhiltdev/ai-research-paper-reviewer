import { Link } from "react-router";

function BrandMark() {
  return (
    <span className="auth-brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M5 4.75h9.5A4.5 4.5 0 0 1 19 9.25v10H9.5A4.5 4.5 0 0 0 5 23.75v-19Z"
          transform="translate(0 -2)"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 8h6M8.5 11.5h7"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default function AuthShell({ children }) {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-showcase">
          <Link className="auth-brand" to="/login" aria-label="folio sign in">
            <BrandMark />
            <span>folio</span>
          </Link>

          <div className="auth-showcase-copy">
            <span className="auth-overline">
              <span className="auth-status-dot" />
              YOUR RESEARCH, IN FOCUS
            </span>
            <h1>
              Make room for
              <br />
              <span>better thinking.</span>
            </h1>
            <p>
              Bring your papers, questions, and ideas together in one
              thoughtful workspace.
            </p>
          </div>

          <div className="auth-quote">
            <span className="auth-quote-mark" aria-hidden="true">
              “
            </span>
            <p>A little more clarity can change the way you see everything.</p>
            <span className="auth-quote-caption">A BETTER WAY TO READ</span>
          </div>

          <div className="auth-showcase-footer">
            <span>READ WITH INTENTION</span>
            <span className="auth-footer-line" />
            <span>01 — 03</span>
          </div>
        </aside>

        <section className="auth-content">
          <div className="auth-mobile-brand">
            <BrandMark />
            <span>folio</span>
          </div>

          <div className="auth-form-wrap">{children}</div>

          <footer className="auth-content-footer">
            <span>Thoughtful tools for curious minds.</span>
            <span>© 2026 folio</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
