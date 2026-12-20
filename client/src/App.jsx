import './App.css';
import { Routes, Route, Link } from 'react-router-dom';

// Ayaan's Auth, RBAC & AI Craving Search
import { ROLES } from './context/AuthContext';
import Navbar from './pages/auth/Navbar';
import ProtectedRoute from './pages/auth/ProtectedRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/auth/Profile';
import RoleDashboard from './pages/auth/RoleDashboard';
import CravingSearch from './pages/ai/CravingSearch';

// Haider's Collections & Reviews
import MyCollections from './pages/collections/MyCollections';
import DishDetailPreview from './pages/reviews/DishDetailPreview';

const dashboard = (role, title, endpoint) => (
  <ProtectedRoute roles={[role]}>
    <RoleDashboard title={title} endpoint={endpoint} />
  </ProtectedRoute>
);

export default function App() {
  return (
    <>
      <Navbar />

      {/* Quick links for modules not yet inside Ayaan's Navbar */}
      <nav>
        <Link to="/">Feed</Link> |{' '}
        <Link to="/ai">AI Search</Link> |{' '}
        <Link to="/compare">Compare</Link> |{' '}
        <Link to="/collections">My Collections</Link> |{' '}
        <Link to="/owner">Owner Dashboard</Link> |{' '}
        <Link to="/admin">Admin</Link>
      </nav>
      <hr />

      <Routes>
        {/* Aimen's routes */}
        <Route path="/" element={<h1>Home Feed (Aimen)</h1>} />
        <Route path="/compare" element={<h1>Compare Dishes (Aimen)</h1>} />

        {/* Ayaan's AI Craving Search + Auth & RBAC */}
        <Route path="/ai" element={<CravingSearch />} />
        <Route path="/ai-search" element={<CravingSearch />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/account/me"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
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

        {/* Haider's Collections & Reviews */}
        <Route path="/collections" element={<MyCollections />} />
        <Route path="/dishes/:id" element={<DishDetailPreview />} />
        <Route
          path="/restaurants/:id"
          element={<h1>Restaurant Menu Page (Aimen/Malaika go here)</h1>}
        />

        {/* Malaika's routes */}
        <Route path="/owner" element={<h1>Owner Dashboard (Malaika)</h1>} />
        <Route path="/admin" element={<h1>Profile &amp; Admin (Malaika)</h1>} />
      </Routes>
    </>
  );
}