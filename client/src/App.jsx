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

// Owner, admin and profile modules
import OwnerDashboard from './pages/owner/OwnerDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import ProfilePage from './pages/profile/ProfilePage';
import ModuleDemoLogin from './pages/owner/ModuleDemoLogin';

// Authentication and AI craving search
import { useAuth, ROLES } from './context/AuthContext';
import ProtectedRoute from './pages/auth/ProtectedRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import RoleDashboard from './pages/auth/RoleDashboard';
import CravingSearch from './pages/ai/CravingSearch';

// Collections
import MyCollections from './pages/collections/MyCollections';
import './styles/cardImages.css'; // keep LAST of the style imports: 16:9 images on every dish card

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
            <NavLink to="/owner" className={({ isActive }) => (isActive ? 'active' : '')}>
              Owner Dashboard
            </NavLink>
          )}

          {role === ROLES.ADMIN && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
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

              <button
                type="button"
                className="dd-btn-outline"
                onClick={handleLogout}
              >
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

          {/* Discovery and menus */}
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

          {/* AI search */}
          <Route
            path="/ai"
            element={<div className="dd-container"><CravingSearch /></div>}
          />

          <Route
            path="/ai-search"
            element={<div className="dd-container"><CravingSearch /></div>}
          />

          {/* Authentication */}
          <Route
            path="/login"
            element={<div className="dd-container"><Login /></div>}
          />

          <Route
            path="/register"
            element={<div className="dd-container"><Register /></div>}
          />

          {/* User profile */}
          <Route
            path="/account/me"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Role dashboards */}
          <Route
            path="/account/user"
            element={dashboard(ROLES.USER, 'Registered User Dashboard', '/auth/access/user')}
          />

          <Route
            path="/account/restaurant"
            element={dashboard(ROLES.RESTAURANT, 'Restaurant Dashboard', '/auth/access/restaurant')}
          />

          <Route
            path="/account/admin"
            element={dashboard(ROLES.ADMIN, 'Admin Dashboard', '/auth/access/admin')}
          />

          {/* Restaurant menu placeholder */}
          <Route
            path="/restaurants/:id"
            element={<div className="dd-container"><h1>Restaurant Menu Page</h1></div>}
          />

          {/* Module 7 - Owner dashboard */}
          <Route
            path="/owner"
            element={
              <ProtectedRoute roles={[ROLES.RESTAURANT, ROLES.ADMIN]}>
                <OwnerDashboard />
              </ProtectedRoute>
            }
          />

          {/* Module 8 - Admin dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={[ROLES.ADMIN]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/module-login" element={<ModuleDemoLogin />} />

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

  return alreadyInsideRouter
    ? <AppContent />
    : <BrowserRouter><AppContent /></BrowserRouter>;
}