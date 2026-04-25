import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import './styles/global.css';
import { getBrands } from './services/api.jsx';

import BrandsPage from './pages/BrandsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MentionsPage from './pages/MentionsPage.jsx';
import ImportPage from './pages/ImportPage.jsx';
import SavedViewsPage from './pages/SavedViewsPage.jsx';

export const BrandContext = createContext(null);
export const useBrand = () => useContext(BrandContext);

function Sidebar({ brands, activeBrand, setActiveBrand }) {
  const nav = useNavigate();

  const handleBrandChange = (e) => {
    const b = brands.find((x) => x._id === e.target.value);
    setActiveBrand(b || null);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span>📡</span>
        <h1>BrandPulse</h1>
      </div>

      <div className="sidebar-brand-select">
        <label>Active Brand</label>
        <select value={activeBrand?._id || ''} onChange={handleBrandChange}>
          <option value="">— Select brand —</option>
          {brands.map((b) => (
            <option key={b._id} value={b._id}>{b.name}</option>
          ))}
        </select>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Analytics</div>
        <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          <span className="icon">📊</span> Dashboard
        </NavLink>
        <NavLink to="/mentions" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          <span className="icon">💬</span> Mentions
        </NavLink>

        <div className="nav-section-label">Management</div>
        <NavLink to="/brands" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          <span className="icon">🏷️</span> Brands
        </NavLink>
        <NavLink to="/views" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          <span className="icon">🔖</span> Saved Views
        </NavLink>

        <div className="nav-section-label">Tools</div>
        <NavLink to="/import" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          <span className="icon">📥</span> Import
        </NavLink>
      </nav>
    </aside>
  );
}

function AppInner() {
  const [brands, setBrands] = useState([]);
  const [activeBrand, setActiveBrand] = useState(null);

  const refreshBrands = async () => {
    try {
      const { data } = await getBrands();
      setBrands(data);
      if (!activeBrand && data.length > 0) setActiveBrand(data[0]);
    } catch (err) {
      console.error('Failed to load brands', err);
    }
  };

  useEffect(() => { refreshBrands(); }, []);

  return (
    <BrandContext.Provider value={{ activeBrand, brands, refreshBrands, setActiveBrand }}>
      <div className="app-layout">
        <Sidebar brands={brands} activeBrand={activeBrand} setActiveBrand={setActiveBrand} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/brands" element={<BrandsPage />} />
            <Route path="/mentions" element={<MentionsPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/views" element={<SavedViewsPage />} />
          </Routes>
        </main>
      </div>
    </BrandContext.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  );
}
