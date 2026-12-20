import './styles/theme.css';
import './styles/discover.css';
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useNavigate,
  useInRouterContext,
} from 'react-router-dom';

// Discovery, menus, details & comparison
import FoodDiscoverPage from './pages/discovery/FoodDiscoverPage';
import ComparePage from './pages/discovery/ComparePage';
import CataloguePage from './pages/discovery/CataloguePage';
import DishDetailsPage from './pages/discovery/DishDetailsPage';

// Ayaan: authentication, role-based access and AI craving search
import { useAuth, ROLES } from './context/AuthContext';
import ProtectedRoute from './pages/auth/ProtectedRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/auth/Profile';
import RoleDashboard from './pages/auth/RoleDashboard';
import CravingSearch from './pages/ai/CravingSearch';

// Haider: collections
import MyCollections from './pages/collections/MyCollections';

const dashboard = (role, title, endpoint) => (
  <ProtectedRoute roles={[role]}>
    <div className="dd-container">
      <RoleDashboard title={title} endpoint={endpoint} />
    </div>
  </ProtectedRoute>
);

function TopBar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="dd-topbar">
      <div className="dd-topbar-inner">
        <Link to="/" className="dd-brand-link">
          🍽️ DishDive
        </Link>

        <nav className="dd-topbar-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Discover
          </NavLink>
          <NavLink to="/catalogue" className={({ isActive }) => (isActive ? 'active' : '')}>
            Menus
          </NavLink>
          <NavLink to="/compare" className={({ isActive }) => (isActive ? 'active' : '')}>
            Compare
          </NavLink>
          <NavLink to="/collections" className={({ isActive }) => (isActive ? 'active' : '')}>
            My Collections
          </NavLink>
          {role === ROLES.RESTAURANT && (
            <NavLink to="/account/restaurant" className={({ isActive }) => (isActive ? 'active' : '')}>
              Owner Dashboard
            </NavLink>
          )}
          {role === ROLES.ADMIN && (
            <NavLink to="/account/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="dd-topbar-auth">
          {!user ? (
            <>
              <Link to="/login" className="dd-btn-outline">Login</Link>
              <Link to="/register" className="dd-btn-solid">Register</Link>
            </>
          ) : (
            <>
              <Link to="/account/me" className="dd-user-pill">
                {user.name} · {role}
              </Link>
              <button type="button" className="dd-btn-outline" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function AppContent() {
  return (
    <div className="dd-shell">
      <TopBar />

      <div className="dd-main">
        <Routes>
          {/* Discovery, menus, details & comparison */}
          <Route path="/" element={<FoodDiscoverPage />} />
          <Route path="/discover" element={<FoodDiscoverPage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/dishes/:id" element={<DishDetailsPage />} />
          <Route path="/dishes/:id/reviews" element={<DishDetailsPage />} />

          {/* Collections */}
          <Route
            path="/collections"
            element={<div className="dd-container"><MyCollections /></div>}
          />

          {/* Auth, RBAC & AI search */}
          <Route path="/ai" element={<div className="dd-container"><CravingSearch /></div>} />
          <Route path="/ai-search" element={<div className="dd-container"><CravingSearch /></div>} />
          <Route path="/login" element={<div className="dd-container"><Login /></div>} />
          <Route path="/register" element={<div className="dd-container"><Register /></div>} />
          <Route
            path="/account/me"
            element={<ProtectedRoute><div className="dd-container"><Profile /></div></ProtectedRoute>}
          />
          <Route path="/account/user" element={dashboard(ROLES.USER, 'Registered User Dashboard', '/auth/access/user')} />
          <Route path="/account/restaurant" element={dashboard(ROLES.RESTAURANT, 'Restaurant Dashboard', '/auth/access/restaurant')} />
          <Route path="/account/admin" element={dashboard(ROLES.ADMIN, 'Admin Dashboard', '/auth/access/admin')} />

          {/* Role-gated placeholders for Malaika's upcoming views */}
          <Route path="/restaurants/:id" element={<div className="dd-container"><h1>Restaurant Menu Page</h1></div>} />
          <Route
            path="/owner"
            element={
              <ProtectedRoute roles={[ROLES.RESTAURANT, ROLES.ADMIN]}>
                <div className="dd-container"><h1>Owner Dashboard</h1></div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={[ROLES.ADMIN]}>
                <div className="dd-container"><h1>Admin Panel</h1></div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>

      <footer className="dd-footer">
        <strong>DishDive</strong>
        <span>Discover food, not restaurants. · Islamabad Edition</span>
      </footer>
    </div>
  );
}

export default function App() {
  const alreadyInsideRouter = useInRouterContext();
  return alreadyInsideRouter ? <AppContent /> : <BrowserRouter><AppContent /></BrowserRouter>;
}