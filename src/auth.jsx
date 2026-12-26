import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  fetchMe,
  getToken,
  loginRequest,
  registerCompanyRequest,
  registerRequest,
  setCompanyKey,
  setToken,
} from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !getToken());

  useEffect(() => {
    function onUnauthorized() {
      setToken(null);
      setTokenState(null);
      setUser(null);
    }
    window.addEventListener("omniresolve:unauthorized", onUnauthorized);
    return () => window.removeEventListener("omniresolve:unauthorized", onUnauthorized);
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) {
          setToken(null);
          setTokenState(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function acceptToken(accessToken) {
    setToken(accessToken);
    setTokenState(accessToken);
    try {
      const me = await fetchMe();
      setUser(me);
      setReady(true);
      return me;
    } catch (err) {
      setToken(null);
      setTokenState(null);
      setUser(null);
      setReady(true);
      throw err;
    }
  }

  const value = useMemo(
    () => ({
      token,
      user,
      ready,
      async login(email, password) {
        const data = await loginRequest(email, password);
        if (!data?.access_token) throw new Error("Login did not return a token.");
        setCompanyKey(data.api_key || null);
        return acceptToken(data.access_token);
      },
      async register({ kind, name, email, password }) {
        const data =
          kind === "company"
            ? await registerCompanyRequest(name, email, password)
            : await registerRequest(email, password);
        if (!data?.access_token) throw new Error("Registration did not return a token.");
        setCompanyKey(data.api_key || null);
        return acceptToken(data.access_token);
      },
      logout() {
        setToken(null);
        setCompanyKey(null);
        setTokenState(null);
        setUser(null);
        setReady(true);
      },
    }),
    [token, user, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
