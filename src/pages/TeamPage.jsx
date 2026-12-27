import { useCallback, useEffect, useState } from "react";
import { isCompanyAdmin } from "../account.js";
import { fetchTeam, inviteStaff, promoteStaff, resendStaffInvite, updateStaff } from "../api.js";
import { useAuth } from "../auth.jsx";
import { isPendingInvite, teamErrorMessage, teamStatusLabel } from "../team.js";

export default function TeamPage() {
  const { user } = useAuth();
  const admin = isCompanyAdmin(user);
  const [people, setPeople] = useState([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [promoteTarget, setPromoteTarget] = useState(null);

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
        if (!cancelled) setError(teamErrorMessage(err, "Could not load the team."));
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
    const sentTo = email.trim();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await inviteStaff(sentTo);
      setEmail("");
      setNotice(`An invite email has been sent to ${sentTo}.`);
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, "Could not invite that person."));
    } finally {
      setBusy(false);
    }
  }

  async function confirmPromote() {
    const person = promoteTarget;
    if (!person) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await promoteStaff(person.id);
      setPromoteTarget(null);
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, "Could not promote that person."));
    } finally {
      setBusy(false);
    }
  }

  async function resend(person) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await resendStaffInvite(person.id);
      setNotice(`An invite email has been sent to ${person.email}.`);
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, "Could not resend that invite."));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(person) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateStaff(person.id, { is_active: !person.is_active });
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, "Could not update that person."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Team</h1>
      <p className="lede">
        Invite staff by email. They set their own password from the link. Staff can work tickets. They cannot
        invite people or promote anyone.
      </p>
      {error ? (
        <p className="error banner" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="banner ok" role="status">
          {notice}
        </p>
      ) : null}
      {admin ? (
        <form className="card panel invite" onSubmit={onInvite}>
          <h2>Invite staff</h2>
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
            <button type="submit" className="approve" disabled={busy}>
              {busy ? "Sending…" : "Send invite"}
            </button>
          </div>
        </form>
      ) : null}
      {loading ? <p className="muted">Loading team…</p> : null}
      {!loading && people.length === 0 ? (
        <section className="card empty">
          <h2>No one else yet</h2>
          <p className="muted">Invited staff get an email to set a password, then sign in on the same page you do.</p>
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
                  <td>{teamStatusLabel(person)}</td>
                  <td>
                    {person.id === user?.id ? (
                      <span className="muted">You</span>
                    ) : (
                      <div className="row-actions">
                        {admin && person.role === "staff" ? (
                          <button
                            type="button"
                            className="ghost"
                            disabled={busy}
                            onClick={() => setPromoteTarget(person)}
                          >
                            Promote to Admin
                          </button>
                        ) : null}
                        {admin && isPendingInvite(person) ? (
                          <button type="button" className="ghost" disabled={busy} onClick={() => resend(person)}>
                            Resend invite
                          </button>
                        ) : (
                          <button type="button" className="ghost" disabled={busy} onClick={() => toggle(person)}>
                            {person.is_active ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {promoteTarget ? (
        <div className="modal-back" onMouseDown={() => !busy && setPromoteTarget(null)}>
          <div
            className="card modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promote-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="promote-title">Promote to Admin</h2>
            <p>
              {promoteTarget.email} will be able to invite staff and promote other people. This cannot be undone
              from this page.
            </p>
            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
            <div className="row-actions">
              <button type="button" className="ghost" disabled={busy} onClick={() => setPromoteTarget(null)}>
                Cancel
              </button>
              <button type="button" className="approve" disabled={busy} onClick={confirmPromote}>
                {busy ? "Promoting…" : "Promote to Admin"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
