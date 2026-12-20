import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth, ROLES } from "../../context/AuthContext";

// Navigation items depend on the role returned by the backend.
export default function Navbar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => { await logout(); navigate("/"); };

  return (
    <header className="nav">
      <Link to="/" className="brand">ðŸ½ï¸ DishDive</Link>
      <nav>
        <NavLink to="/ai">Craving Search</NavLink>
        {role === ROLES.GUEST && (<><NavLink to="/login">Login</NavLink><NavLink to="/register">Register</NavLink></>)}
        {role === ROLES.USER && <NavLink to="/account/user">My Dashboard</NavLink>}
        {role === ROLES.RESTAURANT && <NavLink to="/account/restaurant">Restaurant Dashboard</NavLink>}
        {role === ROLES.ADMIN && <NavLink to="/account/admin">Admin Dashboard</NavLink>}
        {user && <NavLink to="/account/me">My Account</NavLink>}
      </nav>
      <div className="who">
        <span className={`badge role-${role.replace(/\s/g, "").toLowerCase()}`}>{user ? `${user.name} Â· ${role}` : "Guest"}</span>
        {user && <button className="btn small" onClick={onLogout}>Logout</button>}
      </div>
    </header>
  );
}


