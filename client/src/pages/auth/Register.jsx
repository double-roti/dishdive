import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, ROLES } from "../../context/AuthContext";
import { errorMessage } from "../../context/authHelpers";
import { homeFor } from "./Login.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", role: ROLES.USER });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError("");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match");
    setBusy(true);
    try {
      const user = await register(form);
      navigate(homeFor(user.role), { replace: true });
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Create an account</h2>
      {error && <p className="alert" role="alert">{error}</p>}
      <label>Full name<input required maxLength={80} value={form.name} onChange={set("name")} /></label>
      <label>Email<input type="email" required value={form.email} onChange={set("email")} /></label>
      <label>Password<input type="password" required minLength={8} value={form.password} onChange={set("password")} />
        <small className="muted">At least 8 characters, with a letter and a number.</small></label>
      <label>Confirm password<input type="password" required value={form.confirmPassword} onChange={set("confirmPassword")} /></label>
      <label>Account type
        <select value={form.role} onChange={set("role")}>
          {/* Only these two are offered; the backend also rejects anything else (e.g. Admin). */}
          <option>{ROLES.USER}</option>
          <option>{ROLES.RESTAURANT}</option>
        </select>
      </label>
      <button className="btn" disabled={busy}>{busy ? "Creatingâ€¦" : "Register"}</button>
      <p className="muted">Already registered? <Link to="/login">Login</Link></p>
    </form>
  );
}



