import { useEffect } from "react";
import { countBy, statusLabel, summarize, ticketsForView } from "../tickets.js";
import { useTickets } from "../tickets-data.jsx";

function Bars({ title, rows, label }) {
  const max = rows.reduce((highest, [, count]) => Math.max(highest, count), 0);
  return (
    <section className="card panel">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="muted">No tickets yet.</p> : null}
      <ul className="bars">
        {rows.map(([name, count]) => (
          <li key={name}>
            <span>{label ? label(name) : name}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: max ? `${(count / max) * 100}%` : "0%" }} />
            </span>
            <strong>{count}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ReportsPage() {
  const { tickets, loading, error } = useTickets();
  const counts = summarize(tickets);

  useEffect(() => {
    document.title = "Reports · OmniResolve";
  }, []);

  const byStatus = countBy(tickets, "status");
  const byType = countBy(tickets, "ticket_type");
  const byCategory = countBy(tickets, "category");

  return (
    <section>
      <h1>Reports</h1>
      <p className="lede">
        Counts from the tickets this account can see. {counts.heldInsideWindow} of {counts.held}{" "}
        paused tickets are still inside the 30-day keep.
      </p>
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="muted">Loading tickets…</p> : null}
      <div className="stat-grid">
        <div className="stat">
          <span className="muted">Available</span>
          <strong>{ticketsForView(tickets, "available").length}</strong>
        </div>
        <div className="stat">
          <span className="muted">Needs update</span>
          <strong>{counts.needsUpdate}</strong>
        </div>
        <div className="stat">
          <span className="muted">Held inside 30 days</span>
          <strong>{counts.heldInsideWindow}</strong>
        </div>
        <div className="stat">
          <span className="muted">Resolved</span>
          <strong>{counts.resolved}</strong>
        </div>
      </div>
      <div className="panel-grid">
        <Bars title="By status" rows={byStatus} label={statusLabel} />
        <Bars title="By type" rows={byType} />
        <Bars title="By category" rows={byCategory} />
      </div>
    </section>
  );
}
