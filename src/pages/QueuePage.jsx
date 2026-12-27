import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import TicketDetail from "../components/TicketDetail.jsx";
import { useTickets } from "../tickets-data.jsx";
import {
  ageLabel,
  interruptKind,
  keepLabel,
  statusClass,
  statusLabel,
  ticketsForView,
} from "../tickets.js";

const COPY = {
  available: {
    title: "Available",
    lede: "Tickets a person can work. They are open, or still processing, and they are not waiting on an email or a refund.",
    empty: "No tickets are available.",
  },
  "needs-update": {
    title: "Needs update",
    lede: "The graph finished and left these open, so check whether the error has changed. A company can mark a repeat when the same problem came back.",
    empty: "No ticket is waiting on an error check.",
  },
  held: {
    title: "Held a month",
    lede: "The graph paused these. A refund waits on approval, or the ticket waits on an email. Each pause is kept on this list for 30 days, and the row stays after that until someone finishes it.",
    empty: "No ticket is interrupted.",
  },
  all: {
    title: "All tickets",
    lede: "Every ticket on this account, newest first.",
    empty: "No tickets yet.",
  },
  resolved: {
    title: "Resolved",
    lede: "Tickets the graph closed. These are the ones the knowledge base can use later.",
    empty: "No resolved tickets.",
  },
};

export default function QueuePage({ view }) {
  const copy = COPY[view] || COPY.all;
  const { visible, loading, error, reload } = useTickets();
  const [params, setParams] = useSearchParams();
  const tickets = useMemo(() => ticketsForView(visible, view), [visible, view]);
  const requested = Number(params.get("ticket"));
  const selected = tickets.find((ticket) => ticket.id === requested) || tickets[0] || null;

  useEffect(() => {
    document.title = `${copy.title} · OmniResolve`;
  }, [copy.title]);

  function choose(id) {
    const next = new URLSearchParams(params);
    next.set("ticket", String(id));
    setParams(next);
  }

  return (
    <section>
      <h1>{copy.title}</h1>
      <p className="lede">{copy.lede}</p>
      {view === "needs-update" ? (
        <p className="hint">
          Customer scores and the reopen count live with the knowledge base. They are not on this
          list yet.
        </p>
      ) : null}
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="muted">Loading tickets…</p> : null}

      {!loading && !error && tickets.length === 0 ? (
        <section className="card empty">
          <h2>{copy.empty}</h2>
          <p className="muted">New tickets show up here after the graph runs.</p>
        </section>
      ) : null}

      {tickets.length > 0 ? (
        <div className="split">
          <div className="table-wrap">
            <table className="ticket-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Status</th>
                  <th>Type</th>
                  <th>Email</th>
                  <th>{view === "held" ? "Keep" : "Age"}</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => {
                  const active = selected?.id === ticket.id;
                  const hold = interruptKind(ticket);
                  return (
                    <tr
                      key={ticket.id}
                      className={active ? "is-selected" : undefined}
                      onClick={() => choose(ticket.id)}
                    >
                      <td>
                        <button type="button" className="row-button" onClick={() => choose(ticket.id)}>
                          <span className="ticket-id">#{ticket.id}</span>
                          <span className="row-text">{ticket.ticket_text}</span>
                        </button>
                      </td>
                      <td>
                        <span className={statusClass(ticket.status)}>{statusLabel(ticket.status)}</span>
                        {hold ? (
                          <span className="hint block">
                            {hold === "refund"
                              ? "Refund hold"
                              : hold === "password"
                                ? "Password reset"
                                : hold === "verify"
                                  ? "Identity check"
                                  : "Needs email"}
                          </span>
                        ) : null}
                      </td>
                      <td>{ticket.ticket_type || "—"}</td>
                      <td>{ticket.email || "—"}</td>
                      <td>{view === "held" ? keepLabel(ticket) : ageLabel(ticket)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TicketDetail ticket={selected} onChanged={reload} />
        </div>
      ) : null}
    </section>
  );
}
