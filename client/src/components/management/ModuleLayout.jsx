import { Link } from 'react-router-dom';
import './management.css';

export default function ModuleLayout({title, description, children, banner}) {
  return <main className="mm-page">
    <header className="mm-header">
      <div className="mm-header-title"><span className="mm-eyebrow">DISH<span>DIVE</span> · MANAGEMENT</span><h1>{title}</h1><p>{description}</p></div>
      <nav className="mm-nav" aria-label="Module navigation">
        <Link to="/discover">Discover</Link><Link to="/owner">Owner Dashboard</Link>
        <Link to="/profile">My Profile</Link><Link to="/admin">Admin</Link>
        <Link to="/module-login">Demo Login</Link>
      </nav>
    </header>
    {banner && <div className="mm-alert" role="status">{banner}</div>}
    {children}
  </main>;
}
