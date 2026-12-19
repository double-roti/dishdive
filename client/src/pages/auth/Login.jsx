import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth, ROLES } from "../../context/AuthContext";
import { errorMessage } from "../../context/authHelpers";

export const homeFor = (role) =>
  role === ROLES.ADMIN ? "/account/admin" : role === ROLES.RESTAURANT ? "/account/restaurant" : "/account/user";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(location.state?.from || homeFor(user.role), { replace: true });
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Login</h2>
      {error && <p className="alert" role="alert">{error}</p>}
      <label>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
      <button className="btn" disabled={busy}>{busy ? "Signing inâ€¦" : "Login"}</button>
      <p className="muted">No account? <Link to="/register">Register</Link></p>
    </form>
  );
}



