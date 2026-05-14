import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { useTheme } from '../services/ThemeContext';
import { 
  FiHome, FiUsers, FiBookOpen, FiCalendar, FiCheckSquare,
  FiEdit3, FiBell, FiFileText, FiLogOut, FiSun, FiMoon, FiMenu, FiX
} from 'react-icons/fi';
import { useState } from 'react';

const navItems = {
  admin: [
    { path: '/dashboard', icon: <FiHome />, label: 'Dashboard' },
    { path: '/students', icon: <FiUsers />, label: 'Students' },
    { path: '/teachers', icon: <FiBookOpen />, label: 'Teachers' },
    { path: '/attendance', icon: <FiCheckSquare />, label: 'Attendance' },
    { path: '/marks', icon: <FiEdit3 />, label: 'Marks Entry' },
    { path: '/timetable', icon: <FiCalendar />, label: 'Timetable' },
    { path: '/notifications', icon: <FiBell />, label: 'Notifications' },
    { path: '/reports', icon: <FiFileText />, label: 'Reports' },
  ],
  teacher: [
    { path: '/dashboard', icon: <FiHome />, label: 'Dashboard' },
    { path: '/students', icon: <FiUsers />, label: 'My Students' },
    { path: '/attendance', icon: <FiCheckSquare />, label: 'Attendance' },
    { path: '/marks', icon: <FiEdit3 />, label: 'Marks Entry' },
    { path: '/timetable', icon: <FiCalendar />, label: 'Timetable' },
    { path: '/notifications', icon: <FiBell />, label: 'Notifications' },
    { path: '/reports', icon: <FiFileText />, label: 'Reports' },
  ],
  student: [
    { path: '/dashboard', icon: <FiHome />, label: 'Dashboard' },
    { path: '/attendance', icon: <FiCheckSquare />, label: 'My Attendance' },
    { path: '/marks', icon: <FiEdit3 />, label: 'My Marks' },
    { path: '/timetable', icon: <FiCalendar />, label: 'Timetable' },
    { path: '/notifications', icon: <FiBell />, label: 'Notifications' },
    { path: '/reports', icon: <FiFileText />, label: 'My Report' },
  ],
  parent: [
    { path: '/dashboard', icon: <FiHome />, label: 'Dashboard' },
    { path: '/attendance', icon: <FiCheckSquare />, label: 'Attendance' },
    { path: '/marks', icon: <FiEdit3 />, label: 'Marks' },
    { path: '/timetable', icon: <FiCalendar />, label: 'Timetable' },
    { path: '/notifications', icon: <FiBell />, label: 'Notifications' },
    { path: '/reports', icon: <FiFileText />, label: 'Report Card' },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const items = navItems[user?.role] || navItems.student;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        className="nav-btn d-md-none" 
        onClick={() => setOpen(!open)}
        style={{ position: 'fixed', top: 12, left: 12, zIndex: 1100 }}
      >
        {open ? <FiX /> : <FiMenu />}
      </button>

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">CT</div>
          <div>
            <div className="brand-text">CTMS</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Management System</div>
          </div>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Navigation</div>
          {items.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="nav-section" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
          <div className="nav-section-title">Settings</div>
          <button className="nav-link" onClick={toggleTheme} style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left' }}>
            <span className="nav-icon">{theme === 'dark' ? <FiSun /> : <FiMoon />}</span>
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button className="nav-link" onClick={handleLogout} style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--danger)' }}>
            <span className="nav-icon"><FiLogOut /></span>
            Logout
          </button>
        </div>

        {/* User Info */}
        <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="user-avatar">
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.full_name || user?.username}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 999 }} />}
    </>
  );
}
