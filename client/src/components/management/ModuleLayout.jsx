import { Link } from 'react-router-dom';
import { useAuth, ROLES } from '../../context/AuthContext';
import './management.css';

export default function ModuleLayout({title, description, children, banner}) {
  const { user, role } = useAuth();
  return <main className="mm-page">
    <header className="mm-header">
      <div className="mm-header-title"><span className="mm-eyebrow">DISH<span>DIVE</span> · MANAGEMENT</span><h1>{title}</h1><p>{description}</p></div>
      <nav className="mm-nav" aria-label="Module navigation">
        <Link to="/discover">Discover</Link>
        {(role === ROLES.RESTAURANT || role === ROLES.ADMIN) && <Link to="/owner">Owner Dashboard</Link>}
        {user && <Link to="/profile">My Profile</Link>}
        {role === ROLES.ADMIN && <Link to="/admin">Admin</Link>}
        {role !== ROLES.ADMIN && import.meta.env.DEV && <Link to="/module-login">Demo Login</Link>}
      </nav>
    </header>
    {banner && <div className="mm-alert" role="status">{banner}</div>}
    {children}
  </main>;
}
