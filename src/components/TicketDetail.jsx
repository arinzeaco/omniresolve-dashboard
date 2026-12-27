import { useEffect, useState } from "react";
import { canApprove, isPersonal } from "../account.js";
import {
  deleteTicket,
  getCompanyKey,
  markHelpful,
  markRepeat,
  replyWithEmail,
  submitPasswordAnswers,
  updateTicket,
} from "../api.js";
import { useAuth } from "../auth.jsx";
import {
  ageLabel,
  formatWhen,
  interruptKind,
  isResolvedStatus,
  keepLabel,
  needsErrorCheck,
  statusClass,
  statusLabel,
} from "../tickets.js";
import PasswordApproval from "./PasswordApproval.jsx";
import TicketCard from "./TicketCard.jsx";

const EDIT_FIELDS = [
  ["ticket_type", "Type"],
  ["category", "Category"],
  ["diagnosis", "Diagnosis"],
  ["action", "Action"],
  ["summary", "Summary"],
];

function draftFrom(ticket) {
  return Object.fromEntries(EDIT_FIELDS.map(([key]) => [key, ticket?.[key] || ""]));
}

export default function TicketDetail({ ticket, onChanged }) {
  const { user } = useAuth();
  const company = canApprove(user);
  const [draft, setDraft] = useState(() => draftFrom(ticket));
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const kind = interruptKind(ticket);

  useEffect(() => {
    setDraft(draftFrom(ticket));
    setEmail("");
    setAnswers("");
    setError("");
    setNote("");
  }, [ticket?.id]);

  if (!ticket) {
    return (
      <aside className="card detail empty">
        <h2>No ticket selected</h2>
        <p className="muted">Choose a row to see the diagnosis, the action, and what you can do.</p>
      </aside>
    );
  }

  async function onSave(event) {
    event.preventDefault();
    const body = {};
    for (const [key] of EDIT_FIELDS) {
      const next = draft[key].trim();
      const previous = String(ticket[key] || "").trim();
      if (next === previous) continue;
      if (key === "ticket_type" && !next) {
        setError("Type cannot be empty.");
        return;
      }
      body[key] = next || null;
    }
    if (Object.keys(body).length === 0) {
      setNote("No changes to save.");
      return;
    }
    setBusy(true);
    setError("");
    setNote("");
    try {
      await updateTicket(ticket.id, body);
      setNote("Saved.");
      try {
        await onChanged();
      } catch (err) {
        setError(err.message || "Saved, but the list could not be refreshed.");
      }
    } catch (err) {
      setError(err.message || "Could not save this ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function onEmail(event) {
    event.preventDefault();
    const companyKey = getCompanyKey();
    if (!isPersonal(user) && !companyKey) {
      setError("Sign out and sign in again so this browser has the company key.");
      return;
    }
    setBusy(true);
    setError("");
    setNote("");
    try {
      await replyWithEmail(ticket.id, email.trim(), isPersonal(user) ? "" : companyKey);
      setNote("Email sent. The graph is running again.");
      try {
        await onChanged();
      } catch (err) {
        setError(err.message || "Sent, but the list could not be refreshed.");
      }
    } catch (err) {
      setError(err.message || "Could not send that email.");
    } finally {
      setBusy(false);
    }
  }

  async function onAnswers(event) {
    event.preventDefault();
    const companyKey = getCompanyKey();
    if (!isPersonal(user) && !companyKey) {
      setError("Sign out and sign in again so this browser has the company key.");
      return;
    }
    setBusy(true);
    setError("");
    setNote("");
    try {
      await submitPasswordAnswers(ticket.id, answers.trim(), isPersonal(user) ? "" : companyKey);
      setNote("Answers sent.");
      try {
        await onChanged();
      } catch (err) {
        setError(err.message || "Sent, but the list could not be refreshed.");
      }
    } catch (err) {
      setError(err.message || "Could not send those answers.");
    } finally {
      setBusy(false);
    }
  }

  async function onHelpful() {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const saved = await markHelpful(ticket.id);
      const rating = saved?.rating;
      setNote(
        rating == null
          ? "Marked helpful."
          : `Marked helpful. Stored rating is now ${Number(rating).toFixed(1)}.`,
      );
    } catch (err) {
      setError(err.message || "Could not mark this resolution helpful.");
    } finally {
      setBusy(false);
    }
  }

  async function onRepeat() {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await markRepeat(ticket.id);
      setNote("Marked as a repeat. The ticket list does not return that flag yet.");
      try {
        await onChanged();
      } catch (err) {
        setError(err.message || "Marked, but the list could not be refreshed.");
      }
    } catch (err) {
      setError(err.message || "Could not mark this ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    const ok = window.confirm(
      `Delete ticket ${ticket.id}? This removes it from the list. A resolved copy in the knowledge base stays.`,
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    try {
      await deleteTicket(ticket.id);
      await onChanged();
    } catch (err) {
      setError(err.message || "Could not delete this ticket.");
      setBusy(false);
    }
  }

  return (
    <aside className="card detail" aria-live="polite">
      <header className="ticket-head">
        <p className="ticket-id">Ticket {ticket.id}</p>
        <p className={statusClass(ticket.status)}>{statusLabel(ticket.status)}</p>
      </header>
      <p className="ticket-text">{ticket.ticket_text}</p>
      <dl className="facts">
        <div>
          <dt>Email</dt>
          <dd>{ticket.email || "—"}</dd>
        </div>
        <div>
          <dt>Opened</dt>
          <dd>
            {formatWhen(ticket)} · {ageLabel(ticket)}
          </dd>
        </div>
        {kind ? (
          <div>
            <dt>Hold</dt>
            <dd>
              {kind === "refund"
                ? "Refund approval"
                : kind === "password"
                  ? "Password reset approval"
                  : kind === "verify"
                    ? "Waiting for identity answers"
                    : "Waiting for an email"}
            </dd>
          </div>
        ) : null}
        {kind ? (
          <div>
            <dt>Keep</dt>
            <dd>{keepLabel(ticket)}</dd>
          </div>
        ) : null}
      </dl>

      {kind === "refund" && company ? <TicketCard ticket={ticket} onDone={onChanged} /> : null}
      {kind === "password" && company ? <PasswordApproval ticket={ticket} onDone={onChanged} /> : null}

      {kind === "verify" ? (
        <form onSubmit={onAnswers}>
          <label htmlFor={`answers-${ticket.id}`}>Identity answers</label>
          <textarea
            id={`answers-${ticket.id}`}
            rows={4}
            required
            value={answers}
            disabled={busy}
            onChange={(event) => setAnswers(event.target.value)}
          />
          <p className="hint">{ticket.summary}</p>
          <button type="submit" className="approve inline" disabled={busy}>
            {busy ? "Sending…" : "Send answers"}
          </button>
        </form>
      ) : null}

      {kind === "email" ? (
        <form onSubmit={onEmail}>
          <label htmlFor={`email-${ticket.id}`}>Customer email</label>
          <input
            id={`email-${ticket.id}`}
            type="email"
            required
            value={email}
            disabled={busy}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p className="hint">This resumes the paused ticket.</p>
          <button type="submit" className="approve inline" disabled={busy}>
            {busy ? "Sending…" : "Send email"}
          </button>
        </form>
      ) : null}

      {company && isResolvedStatus(ticket.status) ? (
        <div className="detail-block">
          <h2>This resolution</h2>
          <p className="hint">
            Mark it helpful when this answer should rank higher the next time a similar ticket
            arrives.
          </p>
          <button type="button" className="ghost" disabled={busy} onClick={onHelpful}>
            Mark helpful
          </button>
        </div>
      ) : null}

      {company && needsErrorCheck(ticket) ? (
        <div className="detail-block">
          <h2>Check the error</h2>
          <p className="hint">
            This ticket stayed open. If the same problem came back, mark it as a repeat. CSAT and
            the reopen count are not on the ticket list yet.
          </p>
          <button type="button" className="ghost" disabled={busy} onClick={onRepeat}>
            Mark as repeat
          </button>
        </div>
      ) : null}

      {company ? (
        <form className="detail-block" onSubmit={onSave}>
          <h2>Update the row</h2>
          <p className="hint">This saves the stored text. It does not run the graph again.</p>
          {EDIT_FIELDS.map(([key, label]) => (
            <div key={key}>
              <label htmlFor={`${key}-${ticket.id}`}>{label}</label>
              {key === "ticket_type" || key === "category" ? (
                <input
                  id={`${key}-${ticket.id}`}
                  value={draft[key]}
                  disabled={busy}
                  onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
                />
              ) : (
                <textarea
                  id={`${key}-${ticket.id}`}
                  rows={3}
                  value={draft[key]}
                  disabled={busy}
                  onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
                />
              )}
            </div>
          ))}
          <button type="submit" className="approve inline" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </form>
      ) : (
        <dl className="facts">
          <div>
            <dt>Diagnosis</dt>
            <dd>{ticket.diagnosis || "—"}</dd>
          </div>
          <div>
            <dt>Action</dt>
            <dd>{ticket.action || "—"}</dd>
          </div>
          <div>
            <dt>Summary</dt>
            <dd>{ticket.summary || "—"}</dd>
          </div>
        </dl>
      )}

      {note ? <p className="hint">{note}</p> : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      {company ? (
        <button type="button" className="reject inline" disabled={busy} onClick={onDelete}>
          Delete ticket
        </button>
      ) : null}
    </aside>
  );
}
