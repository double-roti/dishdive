import { useEffect, useState } from "react";
import api from "../../axios";
import { errorMessage } from "../../context/authHelpers";
import { useAuth } from "../../context/AuthContext";

// Endpoints used by the "authorization demo" - each requires a specific role on the backend.
const PROBES = [
  { label: "User area", path: "/auth/access/user" },
  { label: "Restaurant area", path: "/auth/access/restaurant" },
  { label: "Admin area", path: "/auth/access/admin" },
];

export default function RoleDashboard({ title, endpoint }) {
  const { user, role } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [probes, setProbes] = useState({});
  // The role-check demo is a developer/viva tool: hidden for normal users, shown only at  ...?demo=1
  const showDemo = new URLSearchParams(window.location.search).has("demo");

  useEffect(() => {
    api.get(endpoint).then((r) => setData(r.data)).catch((e) => setError(errorMessage(e)));
  }, [endpoint]);

  const probe = async (p) => {
    try { const r = await api.get(p.path); setProbes((s) => ({ ...s, [p.path]: `${r.status} allowed` })); }
    catch (e) { setProbes((s) => ({ ...s, [p.path]: `${e.response?.status ?? "ERR"} ${errorMessage(e)}` })); }
  };

  return (
    <>
      <div className="card">
        <h2>{title}</h2>
        <p>Signed in as <strong>{user.name}</strong> with role <strong>{role}</strong>.</p>
        {error && <p className="alert">{error}</p>}
        {data && <p>{data.message}</p>}
        {data?.stats && <div className="tags">{Object.entries(data.stats).map(([k, v]) => <span key={k} className="tag filter"><b>{k}:</b> {v}</span>)}</div>}
        {data?.restaurant && <p className="muted">Restaurant profile: <strong>{data.restaurant.name}</strong> · {data.dishCount} dish(es)</p>}
      </div>

      {showDemo && <div className="card">
        <h3>Backend authorization demo</h3>
        <p className="muted">Each button calls a real API route. The server answers 200 or 403 depending on your role.</p>
        {PROBES.map((p) => (
          <p key={p.path}>
            <button className="btn small" onClick={() => probe(p)}>{p.label}</button>{" "}
            <code>GET /api{p.path}</code> → <strong>{probes[p.path] || "not tried"}</strong>
          </p>
        ))}
      </div>}
    </>
  );
}


