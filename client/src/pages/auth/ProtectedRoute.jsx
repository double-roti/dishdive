import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// UX-only guard. The backend independently enforces every permission.
export default function ProtectedRoute({ roles, children }) {
  const { user, role, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="center muted">Loadingâ€¦</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(role))
    return (
      <div className="card narrow">
        <h2>Access denied</h2>
        <p>Your role (<strong>{role}</strong>) cannot view this page. Required: {roles.join(" or ")}.</p>
      </div>
    );
  return children;
}

