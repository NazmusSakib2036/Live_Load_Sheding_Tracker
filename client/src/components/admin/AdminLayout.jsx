import React from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';

const AdminLayout = () => {
  const navigate = useNavigate();
  const username = localStorage.getItem('admin_username') || 'Admin';

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_username');
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
    { to: '/admin/reports', icon: '🧾', label: 'Reports' },
    { to: '/admin/analytics', icon: '📈', label: 'Analytics' },
    { to: '/admin/monitor', icon: '📡', label: 'Live Monitor' },
    { to: '/admin/settings', icon: '⚙️', label: 'Settings' }
  ];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <span className="admin-logo-icon">⚡</span>
          <div>
            <div className="admin-sidebar-title">LoadShed</div>
            <div className="admin-sidebar-sub">Admin Panel</div>
          </div>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user">
            <span className="user-icon">👤</span>
            <span>{username}</span>
          </div>
          <button className="admin-logout-btn" onClick={handleLogout}>Logout</button>
          <a href="/" className="admin-map-link">← Back to Map</a>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
