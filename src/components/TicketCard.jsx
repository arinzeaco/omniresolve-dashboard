import { useState } from "react";
import { approveRefund, rejectRefund } from "../api.js";
import { approvalAmount, currentRefundAmount, formatAmount } from "../tickets.js";

export default function TicketCard({ ticket, onDone }) {
  const [override, setOverride] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const proposed = currentRefundAmount(ticket);
  const amountId = `amount-${ticket.id}`;

  async function decide(approved) {
    const parsed = approvalAmount(override);
    if (approved && !parsed.ok) {
      setError("Enter a valid amount, or leave the field blank.");
      return;
    }

    setBusy(true);
    setError("");
    let saved = false;
    try {
      if (approved) await approveRefund(ticket.id, parsed.amount);
      else await rejectRefund(ticket.id);
      saved = true;
      await onDone();
    } catch (err) {
      if (saved) {
        setError(err.message || "Updated, but the list could not be refreshed.");
      } else {
        setError(err.message || "Could not update this ticket.");
        if (err.status === 400 || err.status === 404) {
          try {
            await onDone();
          } catch {
            // Keep the action error on screen.
          }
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
        <p className="status">Pending approval</p>
      </header>

      <p className="ticket-text">{ticket.ticket_text}</p>

      <dl className="facts">
        <div>
          <dt>Proposed action</dt>
          <dd>{ticket.action || "—"}</dd>
        </div>
        <div>
          <dt>Current refund</dt>
          <dd>{formatAmount(proposed)}</dd>
        </div>
      </dl>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          decide(true);
        }}
      >
        <label htmlFor={amountId}>
          Override amount <span className="optional">optional</span>
        </label>
        <input
          id={amountId}
          name="amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder={proposed == null ? "Amount" : formatAmount(proposed).slice(1)}
          value={override}
          disabled={busy}
          onChange={(event) => setOverride(event.target.value)}
        />
        <p className="hint">Leave blank to approve the current amount.</p>

        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="actions">
          <button type="submit" className="approve" disabled={busy}>
            {busy ? "Saving…" : "Approve"}
          </button>
          <button
            type="button"
            className="reject"
            disabled={busy}
            onClick={() => decide(false)}
          >
            Reject
          </button>
        </div>
      </form>
    </article>
  );
}
