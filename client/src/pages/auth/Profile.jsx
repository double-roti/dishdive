import { useEffect, useState } from "react";
import api from "../../axios";
import { errorMessage } from "../../context/authHelpers";

// Loads the profile fresh from GET /api/auth/me.
export default function Profile() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/auth/me").then((r) => setUser(r.data.user)).catch((e) => setError(errorMessage(e))); }, []);

  return (
    <div className="card narrow">
      <h2>My profile</h2>
      {error && <p className="alert">{error}</p>}
      {!user && !error && <p className="muted">Loadingâ€¦</p>}
      {user && (
        <dl>
          <dt>Name</dt><dd>{user.name}</dd>
          <dt>Email</dt><dd>{user.email}</dd>
          <dt>Role</dt><dd>{user.role}</dd>
          <dt>Member since</dt><dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
        </dl>
      )}
    </div>
  );
}


