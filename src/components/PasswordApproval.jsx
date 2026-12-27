import { useState } from "react";
import { decidePasswordReset } from "../api.js";
import { passwordResetExpired, passwordResetExpiry } from "../tickets.js";

export default function PasswordApproval({ ticket, onDone }) {
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const expired = passwordResetExpired(ticket);
  const expiry = passwordResetExpiry(ticket);

  async function decide(approved) {
    if (approved && !verified) {
      setError("Confirm that you verified this customer's identity.");
      return;
    }
    setBusy(true);
    setError("");
    let saved = false;
    try {
      await decidePasswordReset(ticket.id, approved, approved ? verified : false);
      saved = true;
      await onDone();
    } catch (err) {
      setError(err.message || "Could not update this ticket.");
      if (saved) {
        setError(err.message || "Updated, but the list could not be refreshed.");
      } else if (err.status === 400 || err.status === 404) {
        try {
          await onDone();
        } catch {
          // Keep the action error on screen.
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card ticket">
      <header className="ticket-head">
        <p className="ticket-id">Ticket {ticket.id}</p>
        <p className="status">Password reset</p>
      </header>
      <p className="ticket-text">{ticket.ticket_text}</p>
      <p className="hint">{ticket.summary}</p>
      {expiry ? (
        <p className="hint">
          {expired ? "This approval has expired." : `Staff can approve until ${expiry.toLocaleString()}.`}
        </p>
      ) : null}
      <label className="switch" htmlFor={`identity-${ticket.id}`}>
        <input
          id={`identity-${ticket.id}`}
          type="checkbox"
          checked={verified}
          disabled={busy || expired}
          onChange={(event) => setVerified(event.target.checked)}
        />
        I verified this customer's identity
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="actions">
        <button type="button" className="approve" disabled={busy || expired || !verified} onClick={() => decide(true)}>
          {busy ? "Saving…" : "Approve reset"}
        </button>
        <button type="button" className="reject" disabled={busy} onClick={() => decide(false)}>
          Reject
        </button>
      </div>
    </article>
  );
}
