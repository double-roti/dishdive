import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import MyCollections from './pages/collections/MyCollections';
import DishDetailPreview from './pages/reviews/DishDetailPreview';
// Teammates will uncomment / add their 1 import line here when ready:
// import Login from './pages/auth/Login';
// import CravingSearch from './pages/ai/CravingSearch';
// import HomeFeed from './pages/discovery/HomeFeed';
// import CompareDishes from './pages/discovery/CompareDishes';
// import OwnerDashboard from './pages/owner/OwnerDashboard';
// import AdminPanel from './pages/admin/AdminPanel';

export default function App() {
  return (
    <BrowserRouter>
      {/* Shared temp navbar so everyone can click straight to their own page */}
      <nav>
        <Link to="/">Feed</Link> |{' '}
        <Link to="/ai-search">AI Search</Link> |{' '}
        <Link to="/compare">Compare</Link> |{' '}
        <Link to="/collections">My Collections</Link> |{' '}
        <Link to="/owner">Owner Dashboard</Link> |{' '}
        <Link to="/admin">Admin</Link> |{' '}
        <Link to="/login">Login</Link>
      </nav>
      <hr />

      <Routes>
        {/* Aimen's routes */}
        <Route path="/" element={<h1>Home Feed (Aimen)</h1>} />
        <Route path="/compare" element={<h1>Compare Dishes (Aimen)</h1>} />

        {/* Ayaan's routes */}
        <Route path="/login" element={<h1>Login / Register (Ayaan)</h1>} />
        <Route path="/ai-search" element={<h1>AI Craving Search (Ayaan)</h1>} />

        {/* Haider's routes */}
        <Route path="/collections" element={<MyCollections />} />
        <Route path="/dishes/:id" element={<DishDetailPreview />} />
        <Route path="/restaurants/:id" element={<h1>Restaurant Menu Page (Aimen/Malaika go here)</h1>} />

        {/* Malaika's routes */}
        <Route path="/owner" element={<h1>Owner Dashboard (Malaika)</h1>} />
        <Route path="/admin" element={<h1>Profile &amp; Admin (Malaika)</h1>} />
      </Routes>
    </BrowserRouter>
  );
}