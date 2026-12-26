import { useCallback, useEffect, useState } from "react";
import { fetchTeam, inviteStaff, updateStaff } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function TeamPage() {
  const { user } = useAuth();
  const [people, setPeople] = useState([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const rows = await fetchTeam();
    setPeople(Array.isArray(rows) ? rows : []);
    setError("");
  }, []);

  useEffect(() => {
    document.title = "Team · OmniResolve";
  }, []);

  useEffect(() => {
    let cancelled = false;
    load()
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load the team.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function onInvite(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await inviteStaff(email.trim(), password);
      setEmail("");
      setPassword("");
      await load();
    } catch (err) {
      setError(err.message || "Could not invite that person.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(person) {
    setBusy(true);
    setError("");
    try {
      await updateStaff(person.id, { is_active: !person.is_active });
      await load();
    } catch (err) {
      setError(err.message || "Could not update that person.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Team</h1>
      <p className="lede">Invite staff into this company. Staff can work tickets. They cannot invite people.</p>
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      <form className="card panel invite" onSubmit={onInvite}>
        <h2>Invite</h2>
        <div className="invite-fields">
          <div>
            <label htmlFor="invite-email">Email</label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              disabled={busy}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="invite-password">Temporary password</label>
            <input
              id="invite-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              disabled={busy}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <button type="submit" className="approve" disabled={busy}>
            {busy ? "Saving…" : "Invite"}
          </button>
        </div>
      </form>
      {loading ? <p className="muted">Loading team…</p> : null}
      {!loading && people.length === 0 ? (
        <section className="card empty">
          <h2>No one else yet</h2>
          <p className="muted">Invited staff sign in on the same page you do.</p>
        </section>
      ) : null}
      {people.length > 0 ? (
        <div className="table-wrap">
          <table className="ticket-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <td>{person.email}</td>
                  <td>{person.role}</td>
                  <td>{person.is_active ? "Active" : "Inactive"}</td>
                  <td>
                    {person.id === user?.id ? (
                      <span className="muted">You</span>
                    ) : (
                      <button type="button" className="ghost" disabled={busy} onClick={() => toggle(person)}>
                        {person.is_active ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
