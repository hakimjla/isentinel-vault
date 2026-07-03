import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, FolderOpen, Activity, Share2,
  ShieldCheck, User, LogOut, Menu, X,
  Globe, CalendarDays, Search
} from 'lucide-react';
import Logo from './Logo';
import NotificationBell from './NotificationBell';
import './Layout.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const handleLogout = () => { logout(); navigate('/login'); };

  const navItems = [
    { to: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/files', icon: <FolderOpen size={20} />, label: 'File Manager' },
    { to: '/search', icon: <Search size={20} />, label: 'Search Files' },
    { to: '/monitoring', icon: <Activity size={20} />, label: 'Monitoring' },
    { to: '/sharing', icon: <Share2 size={20} />, label: 'Sharing' },
    { to: '/geo', icon: <Globe size={20} />, label: 'Geo Map' },
    { to: '/heatmap', icon: <CalendarDays size={20} />, label: 'Heatmap' },
    ...(user?.is_admin ? [{ to: '/admin', icon: <ShieldCheck size={20} />, label: 'Admin Panel' }] : []),
    { to: '/profile', icon: <User size={20} />, label: 'Profile' },
  ];

  return (
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo">
            {sidebarOpen
              ? <Logo size={32} showText={true} />
              : <Logo size={32} showText={false} />
            }
          </div>
          <button className="toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              {sidebarOpen && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
            {sidebarOpen && (
              <div className="user-details">
                <span className="user-name">{user?.full_name || user?.username}</span>
                <span className="user-role">{user?.is_admin ? 'Administrator' : 'User'}</span>
              </div>
            )}
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <Logo size={28} showText={true} textColor="#1e293b" />
          </div>
          <div className="topbar-right">
            <NotificationBell />
            <div className="topbar-avatar">{user?.username?.[0]?.toUpperCase()}</div>
          </div>
        </header>
        <div className="content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
