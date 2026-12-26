import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { isPersonal } from "../account.js";
import { createTicket } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useTickets } from "../tickets-data.jsx";

export default function NewTicket({ onClose }) {
  const { user } = useAuth();
  const { reload } = useTickets();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await createTicket({
        personal: isPersonal(user),
        text: text.trim(),
        email: email.trim(),
      });
      await reload();
      onClose();
      if (created?.id) navigate(`/tickets?ticket=${created.id}`);
      else navigate("/tickets");
    } catch (err) {
      setError(err.message || "Could not open that ticket.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <form
        className="card modal"
        role="dialog"
        aria-labelledby="new-ticket-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
      >
        <p className="eyebrow">Inbox</p>
        <h2 id="new-ticket-title">New ticket</h2>
        <p className="lede">
          {isPersonal(user)
            ? "This opens a ticket on your account and runs the graph."
            : "This opens a ticket for your company and runs the graph."}
        </p>
        <label htmlFor="ticket-text">What happened</label>
        <textarea
          id="ticket-text"
          name="ticket_text"
          rows={5}
          required
          maxLength={5000}
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
        />
        <label htmlFor="ticket-email">
          Customer email <span className="optional">optional</span>
        </label>
        <input
          id="ticket-email"
          name="email"
          type="email"
          maxLength={255}
          value={email}
          disabled={busy}
          onChange={(event) => setEmail(event.target.value)}
        />
        <p className="hint">Leave the email blank and the ticket pauses until someone supplies it.</p>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="actions">
          <button type="button" className="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="approve" disabled={busy}>
            {busy ? "Running…" : "Open ticket"}
          </button>
        </div>
        {busy ? <p className="hint">The graph can take a minute.</p> : null}
      </form>
    </div>
  );
}
