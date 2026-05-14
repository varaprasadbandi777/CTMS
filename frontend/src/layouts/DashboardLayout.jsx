import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../services/AuthContext';
import { FiBell, FiSearch } from 'react-icons/fi';

export default function DashboardLayout() {
  const { user } = useAuth();

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <div className="main-content">
        <header className="top-navbar">
          <div className="page-title">
            Welcome, {user?.first_name || user?.username}
          </div>
          <div className="navbar-actions">
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-control-glass"
                placeholder="Search..."
                style={{ width: 220, paddingLeft: '2.2rem', fontSize: '0.85rem' }}
              />
              <FiSearch style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            </div>
            <button className="nav-btn">
              <FiBell />
              <span className="badge-dot"></span>
            </button>
            <div className="user-avatar">
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
