import { useEffect, useState } from "react";
import { apiBase, getCompanyKey, sendCompanyChat } from "../api.js";
import { useTickets } from "../tickets-data.jsx";

export default function ChatPage() {
  const { reload } = useTickets();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const companyKey = getCompanyKey();
  const example = [
    `POST ${apiBase()}/chat`,
    `X-API-Key: ${companyKey || "YOUR_COMPANY_KEY"}`,
    "Content-Type: application/json",
    "",
    '{"message": "I was debited twice", "email": "customer@example.com"}',
  ].join("\n");

  useEffect(() => {
    document.title = "Ticket widget · OmniResolve";
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    if (!companyKey) {
      setError("Sign out and sign in again. The company key is shown after that sign-in.");
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const created = await sendCompanyChat(message.trim(), email.trim(), companyKey);
      setResult(created);
      setMessage("");
      await reload();
    } catch (err) {
      setError(err.message || "Could not send that message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Ticket widget</h1>
      <p className="lede">
        Your site sends a customer message with the company key. That runs the same graph as a new
        ticket and stores it on this company.
      </p>
      <div className="panel-grid">
        <section className="card panel">
          <h2>Company key</h2>
          {companyKey ? (
            <pre className="code">{companyKey}</pre>
          ) : (
            <p className="hint">
              This browser does not have the key yet. Sign out and sign in again. Login returns it
              once per session.
            </p>
          )}
          <p className="hint">This key opens tickets. The site key on the other page answers from PDFs.</p>
        </section>
        <section className="card panel">
          <h2>Request</h2>
          <pre className="code">{example}</pre>
        </section>
      </div>
      <form className="card panel" onSubmit={onSubmit}>
        <h2>Try the widget</h2>
        <label htmlFor="chat-message">Message</label>
        <textarea
          id="chat-message"
          rows={4}
          required
          value={message}
          disabled={busy}
          onChange={(event) => setMessage(event.target.value)}
        />
        <label htmlFor="chat-email">
          Customer email <span className="optional">optional</span>
        </label>
        <input
          id="chat-email"
          type="email"
          value={email}
          disabled={busy}
          onChange={(event) => setEmail(event.target.value)}
        />
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="approve inline" disabled={busy || !companyKey}>
          {busy ? "Running…" : "Send"}
        </button>
        {result ? (
          <p className="hint">
            Ticket {result.id} is {String(result.status || "saved").replaceAll("_", " ")}.
            {result.message ? ` ${result.message}` : ""}
          </p>
        ) : null}
      </form>
    </section>
  );
}
