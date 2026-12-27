import { useEffect } from "react";
import PasswordApproval from "../components/PasswordApproval.jsx";
import TicketCard from "../components/TicketCard.jsx";
import { useTickets } from "../tickets-data.jsx";
import { interruptKind, ticketsForView } from "../tickets.js";

export default function PendingPage() {
  const { visible, loading, error, reload } = useTickets();
  const tickets = ticketsForView(visible, "pending");

  useEffect(() => {
    document.title = "Refund approvals · OmniResolve";
  }, []);

  return (
    <section>
      <div className="section-head">
        <div>
          <h1>Approvals</h1>
          <p className="lede">
            Refunds wait on an amount. Password resets wait until a staff member confirms the
            customer's identity. A password approval lasts 15 minutes.
          </p>
        </div>
        <button type="button" className="ghost" onClick={() => reload().catch(() => {})}>
          Refresh
        </button>
      </div>
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="muted">Loading pending tickets…</p> : null}
      {!loading && !error && tickets.length === 0 ? (
        <section className="card empty">
          <h2>Nothing waiting</h2>
          <p className="muted">Tickets with status pending approval show up here, and on Held a month.</p>
        </section>
      ) : null}
      <div className="approval-grid">
        {tickets.map((ticket) =>
          interruptKind(ticket) === "password" ? (
            <PasswordApproval key={ticket.id} ticket={ticket} onDone={reload} />
          ) : (
            <TicketCard key={ticket.id} ticket={ticket} onDone={reload} />
          ),
        )}
      </div>
    </section>
  );
}
