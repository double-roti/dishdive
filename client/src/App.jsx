import './App.css';
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useParams,
  useInRouterContext,
} from 'react-router-dom';

// Aimen: dish discovery, restaurant menus, details, comparison
import UnifiedDiscoverPage from './pages/discovery/UnifiedDiscoverPage';
import UnifiedComparePage from './pages/discovery/UnifiedComparePage';
import CataloguePage from './pages/discovery/CataloguePage';
import DishDetailsPage from './pages/discovery/DishDetailsPage';

// Ayaan: authentication, role-based access and AI craving search
import { ROLES } from './context/AuthContext';
import Navbar from './pages/auth/Navbar';
import ProtectedRoute from './pages/auth/ProtectedRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/auth/Profile';
import RoleDashboard from './pages/auth/RoleDashboard';
import CravingSearch from './pages/ai/CravingSearch';

// Haider: collections and reviews
import MyCollections from './pages/collections/MyCollections';
import DishDetailPreview from './pages/reviews/DishDetailPreview';

const dashboard = (role, title, endpoint) => (
  <ProtectedRoute roles={[role]}>
    <RoleDashboard title={title} endpoint={endpoint} />
  </ProtectedRoute>
);

// Give Haider's reviews their own route without losing Aimen's dish details.
function DishView({ reviews = false }) {
  const { id } = useParams();
  return (
    <>
      <nav aria-label="Dish sections" style={{ display: 'flex', gap: '1rem', padding: '1rem 5%' }}>
        <Link to={`/dishes/${id}`}>Dish details</Link>
        <Link to={`/dishes/${id}/reviews`}>Reviews & collections</Link>
      </nav>
      {reviews ? <DishDetailPreview /> : <DishDetailsPage />}
    </>
  );
}

function AppContent() {
  return (
    <div className="dd-shell">
      <Navbar />
      <header className="dd-header">
        <div className="dd-header-inner">
          <nav className="dd-nav" aria-label="Explore DISHDIVE">
            <NavLink to="/discover" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Discover</NavLink>
            <NavLink to="/catalogue" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Restaurant menus</NavLink>
            <NavLink to="/compare" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Compare</NavLink>
            <NavLink to="/ai" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>AI Search</NavLink>
            <NavLink to="/collections" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>My Collections</NavLink>
            <NavLink to="/owner" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Owner</NavLink>
            <NavLink to="/admin" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Admin</NavLink>
          </nav>
        </div>
      </header>

      <Routes>
        {/* Aimen's fully implemented pages */}
        <Route path="/" element={<UnifiedDiscoverPage />} />
        <Route path="/discover" element={<UnifiedDiscoverPage />} />
        <Route path="/catalogue" element={<CataloguePage />} />
        <Route path="/compare" element={<UnifiedComparePage />} />
        <Route path="/dishes/:id" element={<DishView />} />

        {/* Haider's collections and reviews */}
        <Route path="/collections" element={<MyCollections />} />
        <Route path="/dishes/:id/reviews" element={<DishView reviews />} />

        {/* Ayaan's auth, RBAC and AI search */}
        <Route path="/ai" element={<CravingSearch />} />
        <Route path="/ai-search" element={<CravingSearch />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account/me" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/account/user" element={dashboard(ROLES.USER, 'Registered User Dashboard', '/auth/access/user')} />
        <Route path="/account/restaurant" element={dashboard(ROLES.RESTAURANT, 'Restaurant Dashboard', '/auth/access/restaurant')} />
        <Route path="/account/admin" element={dashboard(ROLES.ADMIN, 'Admin Dashboard', '/auth/access/admin')} />

        {/* Shared restaurant and future Malaika views (team placeholders for now) */}
        <Route path="/restaurants/:id" element={<h1>Restaurant Menu Page (Aimen/Malaika go here)</h1>} />
        <Route path="/owner" element={<h1>Owner Dashboard (Malaika)</h1>} />
        <Route path="/admin" element={<h1>Profile &amp; Admin (Malaika)</h1>} />
      </Routes>

      <footer className="dd-footer">
        <strong>DISHDIVE</strong>
        <span>Discover food, not restaurants. · Semester project demo</span>
      </footer>
    </div>
  );
}

export default function App() {
  // Works whether main.jsx already wraps <App /> in BrowserRouter or not.
  const alreadyInsideRouter = useInRouterContext();
  return alreadyInsideRouter ? (
    <AppContent />
  ) : (
    <BrowserRouter><AppContent /></BrowserRouter>
  );
}
