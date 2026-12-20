import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import DiscoverPage from './pages/discovery/DiscoverPage';
import DishDetailsPage from './pages/discovery/DishDetailsPage';
import ComparePage from './pages/discovery/ComparePage';
import RestaurantCatalogue from './pages/discovery/RestaurantCatalogue';

import UnifiedDiscoverPage from './pages/discovery/UnifiedDiscoverPage';
import UnifiedComparePage from './pages/discovery/UnifiedComparePage';
import CataloguePage from './pages/discovery/CataloguePage';

function App() {
  return (
    <BrowserRouter>
      <div className="dd-shell">
        <header className="dd-header">
          <div className="dd-header-inner">
            <NavLink className="dd-brand" to="/discover">DISH<span>DIVE</span><small>discover food, not restaurants</small></NavLink>
            <nav className="dd-nav" aria-label="Main navigation">
              <NavLink to="/discover" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Discover</NavLink>
              <NavLink to="/compare" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Compare</NavLink>
              <NavLink to="/catalogue" className={({ isActive }) => isActive ? 'dd-nav-link active' : 'dd-nav-link'}>Restaurant menus</NavLink>
              </nav>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<UnifiedDiscoverPage />} />
          <Route path="/discover" element={<UnifiedDiscoverPage />} />
          <Route path="/dishes/:id" element={<DishDetailsPage />} />
          <Route path="/compare" element={<UnifiedComparePage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
        </Routes>
        <footer className="dd-footer">
          <strong>DISHDIVE</strong>
          <span>Discover food, not restaurants. · Semester project demo</span>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
