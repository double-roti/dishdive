import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../axios";
import { getToken, setToken } from "./authHelpers";

// Roles exactly as the backend defines them. "Guest" = not logged in.
export const ROLES = { GUEST: "Guest", USER: "Registered User", RESTAURANT: "Restaurant", ADMIN: "Admin" };

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // comes from GET /api/auth/me - never hardcoded
  const [loading, setLoading] = useState(!!getToken());

  // On load, validate any stored token with the backend.
  useEffect(() => {
    if (!getToken()) return;
    api.get("/auth/me")
      .then((r) => setUser(r.data.user))
      .catch(() => setToken(null)) // invalid/expired token -> become Guest
      .finally(() => setLoading(false));
  }, []);

  const finish = (data) => { setToken(data.token); setUser(data.user); return data.user; };

  const login = useCallback(async (email, password) => finish((await api.post("/auth/login", { email, password })).data), []);
  const register = useCallback(async (form) => finish((await api.post("/auth/register", form)).data), []);
  const logout = useCallback(async () => {
    try { await api.post("/auth/logout"); } catch { /* stateless: client cleanup is what matters */ }
    setToken(null);
    setUser(null);
  }, []);

  const role = user ? user.role : ROLES.GUEST;
  return <AuthContext.Provider value={{ user, role, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}



