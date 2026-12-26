import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { isPersonal } from "./account.js";
import { fetchMyTickets } from "./api.js";
import { useAuth } from "./auth.jsx";
import { matchesQuery, summarize } from "./tickets.js";

const TicketsContext = createContext(null);

export function TicketsProvider({ children }) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const reload = useCallback(async () => {
    if (!user) return [];
    try {
      const items = await fetchMyTickets(isPersonal(user));
      setTickets(items);
      setError("");
      return items;
    } catch (err) {
      setError(err.message || "Could not load tickets.");
      throw err;
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    setLoading(true);
    reload()
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load tickets.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reload, user]);

  const counts = useMemo(() => summarize(tickets), [tickets]);
  const visible = useMemo(
    () => tickets.filter((ticket) => matchesQuery(ticket, query)),
    [tickets, query],
  );

  const value = useMemo(
    () => ({ tickets, visible, loading, error, query, setQuery, reload, counts }),
    [tickets, visible, loading, error, query, reload, counts],
  );

  return <TicketsContext.Provider value={value}>{children}</TicketsContext.Provider>;
}

export function useTickets() {
  const value = useContext(TicketsContext);
  if (!value) throw new Error("useTickets must be used inside TicketsProvider");
  return value;
}
