import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import OwnerDashboard from './pages/owner/OwnerDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import ProfilePage from './pages/profile/ProfilePage';
import ModuleDemoLogin from './pages/owner/ModuleDemoLogin';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/module-login" replace />} />
        <Route path="/owner" element={<OwnerDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/module-login" element={<ModuleDemoLogin />} />
        <Route path="*" element={<Navigate to="/module-login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
