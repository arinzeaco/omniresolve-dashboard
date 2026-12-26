import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function RegisterPage() {
  const { token, ready, register } = useAuth();
  const navigate = useNavigate();
  const [kind, setKind] = useState("user");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const company = kind === "company";

  useEffect(() => {
    document.title = "Create account · OmniResolve";
  }, []);

  if (!ready) return <p className="boot">Checking session…</p>;
  if (token) return <Navigate to="/" replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (company && !companyName.trim()) {
      setError("Enter the company name.");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        kind,
        name: companyName.trim(),
        email: email.trim(),
        password,
      });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Could not create the account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <form className="card login-card" onSubmit={onSubmit}>
        <p className="eyebrow">OmniResolve</p>
        <h1>Create an account</h1>
        <p className="lede">
          {company
            ? "This creates the company and makes you its admin. Staff are invited by that admin. They do not register here."
            : "A normal user account. You see your own tickets, upload documents, and create a site key."}
        </p>

        <fieldset className="account-kind">
          <legend>Account type</legend>
          <label>
            <input
              type="radio"
              name="kind"
              value="user"
              checked={kind === "user"}
              onChange={() => setKind("user")}
            />
            Normal user
          </label>
          <label>
            <input
              type="radio"
              name="kind"
              value="company"
              checked={kind === "company"}
              onChange={() => setKind("company")}
            />
            Company
          </label>
        </fieldset>

        {company ? (
          <>
            <label htmlFor="company-name">Company name</label>
            <input
              id="company-name"
              name="company"
              type="text"
              autoComplete="organization"
              maxLength={255}
              required
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
            />
          </>
        ) : null}

        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <label htmlFor="confirm">Confirm password</label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />

        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="approve" disabled={submitting}>
          {submitting ? "Creating account…" : company ? "Create company" : "Create account"}
        </button>
        <p className="hint switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
