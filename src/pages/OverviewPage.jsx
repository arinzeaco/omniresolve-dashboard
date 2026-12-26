import { useEffect } from "react";
import { Link } from "react-router-dom";
import { canApprove } from "../account.js";
import { useAuth } from "../auth.jsx";
import { ageLabel, keepLabel, statusClass, statusLabel, ticketsForView } from "../tickets.js";
import { useTickets } from "../tickets-data.jsx";

const CARDS = [
  { to: "/available", label: "Available", key: "available", text: "Ready to work" },
  { to: "/needs-update", label: "Needs update", key: "needsUpdate", text: "Check if the error changed" },
  { to: "/held", label: "Held a month", key: "held", text: "Paused, kept 30 days" },
  { to: "/approvals", label: "Refund approvals", key: "pending", text: "Waiting on staff" },
  { to: "/resolved", label: "Resolved", key: "resolved", text: "Closed by the graph" },
  { to: "/tickets", label: "All tickets", key: "all", text: "Everything in this account" },
];

function Preview({ title, to, tickets, empty, showKeep }) {
  return (
    <section className="card panel">
      <header className="ticket-head">
        <h2>{title}</h2>
        <Link to={to}>Open view</Link>
      </header>
      {tickets.length === 0 ? <p className="muted">{empty}</p> : null}
      <ul className="preview">
        {tickets.slice(0, 5).map((ticket) => (
          <li key={ticket.id}>
            <Link to={`${to}?ticket=${ticket.id}`}>
              <span className="ticket-id">#{ticket.id}</span>
              <span className="preview-text">{ticket.ticket_text}</span>
              <span className={statusClass(ticket.status)}>{statusLabel(ticket.status)}</span>
              <span className="muted">{showKeep ? keepLabel(ticket) : ageLabel(ticket)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function OverviewPage() {
  const { user } = useAuth();
  const { visible, counts, loading, error, query } = useTickets();
  const cards = CARDS.filter((card) => card.key !== "pending" || canApprove(user));

  useEffect(() => {
    document.title = "Overview · OmniResolve";
  }, []);

  const available = ticketsForView(visible, "available");
  const needs = ticketsForView(visible, "needs-update");
  const held = ticketsForView(visible, "held");

  return (
    <section>
      <h1>Overview</h1>
      <p className="lede">
        Tickets that are ready, tickets to recheck, and tickets the graph paused. A pause is kept
        here for 30 days.
      </p>
      {query ? <p className="hint">Counts below are the whole inbox. The lists follow your search.</p> : null}
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="muted">Loading tickets…</p> : null}

      <div className="stat-grid">
        {cards.map((card) => (
          <Link className="stat" to={card.to} key={card.key}>
            <span className="muted">{card.label}</span>
            <strong>{counts[card.key] ?? 0}</strong>
            <span className="hint">{card.text}</span>
          </Link>
        ))}
      </div>

      <div className="panel-grid">
        <Preview
          title="Available"
          to="/available"
          tickets={available}
          empty="Nothing is waiting to be worked."
        />
        <Preview
          title="Needs update"
          to="/needs-update"
          tickets={needs}
          empty="No open ticket needs an error check."
        />
        <Preview
          title="Held a month"
          to="/held"
          tickets={held}
          empty="No ticket is paused."
          showKeep
        />
      </div>
    </section>
  );
}
