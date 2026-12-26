import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { roleLabel } from "../account.js";
import { useAuth } from "../auth.jsx";
import { visibleNav } from "../nav.js";
import { useTickets } from "../tickets-data.jsx";
import NewTicket from "./NewTicket.jsx";

export default function Shell() {
  const { user, logout } = useAuth();
  const { counts, query, setQuery } = useTickets();
  const [menu, setMenu] = useState(false);
  const [creating, setCreating] = useState(false);
  const groups = visibleNav(user);

  return (
    <div className="app-shell">
      <aside className={menu ? "sidebar is-open" : "sidebar"}>
        <div className="brand">
          <span className="brand-mark">OR</span>
          <span>OmniResolve</span>
        </div>
        <nav className="side-nav" aria-label="Dashboard">
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label">{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenu(false)}
                >
                  <span>{item.label}</span>
                  {item.soon ? <span className="soon">Soon</span> : null}
                  {!item.soon && item.countKey ? (
                    <span className="count">{counts[item.countKey] ?? 0}</span>
                  ) : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          {user?.email ? <p className="who">{user.email}</p> : null}
          {roleLabel(user) ? <p className="hint">{roleLabel(user)}</p> : null}
        </div>
      </aside>
      {menu ? (
        <button type="button" className="backdrop" aria-label="Close menu" onClick={() => setMenu(false)} />
      ) : null}
      <div className="workspace">
        <header className="workspace-bar">
          <button type="button" className="ghost menu-button" onClick={() => setMenu(true)}>
            Menu
          </button>
          <label className="search">
            <span className="sr">Search tickets</span>
            <input
              type="search"
              name="q"
              placeholder="Search tickets"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button type="button" className="approve" onClick={() => setCreating(true)}>
            New ticket
          </button>
          <button type="button" className="ghost" onClick={logout}>
            Log out
          </button>
        </header>
        <div className="workspace-body">
          <Outlet />
        </div>
      </div>
      {creating ? <NewTicket onClose={() => setCreating(false)} /> : null}
    </div>
  );
}
