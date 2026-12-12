import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CheckSquare, FolderKanban, Calendar,
  BarChart2, Settings, Lock, Sun, Moon,
  Menu, Search, Bell, ChevronsLeft, ChevronsRight, ChevronRight, AlertTriangle, Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { dashboardService } from '../services';
import '../styles/layout.css';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/calendar', icon: Calendar, label: 'Calendar' },
  { to: '/reports', icon: BarChart2, label: 'Reports' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/tasks': 'Tasks',
  '/projects': 'Projects',
  '/calendar': 'Calendar',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export default function MainLayout({ children }) {
  const { user, lock } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('mydays_sidebar_collapsed') === 'true');
  const [search, setSearch] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [alerts, setAlerts] = useState({ overdue: 0, dueToday: 0 });
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const currentPath = location.pathname;
  const isProjectDetail = currentPath.startsWith('/projects/');
  const title = isProjectDetail ? 'Project Details' : (pageTitles[currentPath] || 'MY-DAYS');

  useEffect(() => {
    localStorage.setItem('mydays_sidebar_collapsed', String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    dashboardService.get()
      .then((res) => {
        const s = res.data?.data?.stats;
        if (s) setAlerts({ overdue: s.overdueTasks || 0, dueToday: s.dueTodayTasks || 0 });
      })
      .catch(() => {});
  }, [currentPath]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfileMenu(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLock = () => {
    setShowProfileMenu(false);
    lock();
    navigate('/unlock');
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim()) {
      navigate(`/tasks?search=${encodeURIComponent(search.trim())}`);
    }
  };

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
  const hasAlerts = alerts.overdue > 0 || alerts.dueToday > 0;

  return (
    <div className="layout">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-brand">
            <div className="logo-icon">MD</div>
            <div className="sidebar-brand-text">
              <div className="logo-text">MY-DAYS</div>
              <div className="logo-sub">Workspace</div>
            </div>
          </div>
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main Navigation">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              data-tooltip={label}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}

          <div className="nav-divider" />

          <button
            className="nav-item"
            data-tooltip={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={18} style={{ flexShrink: 0 }} /> : <Moon size={18} style={{ flexShrink: 0 }} />}
            <span className="nav-label">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <button
            className="nav-item"
            data-tooltip="Lock Now"
            onClick={handleLock}
            style={{ color: 'rgba(248,113,113,0.88)' }}
          >
            <Lock size={18} style={{ flexShrink: 0 }} />
            <span className="nav-label">Lock Now</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div
            className="user-profile"
            onClick={() => { navigate('/settings'); setSidebarOpen(false); }}
            title={`${user?.name || 'User'} — Settings`}
          >
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="header">
          <div className="header-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div>
              {isProjectDetail && (
                <div className="header-breadcrumb">
                  <span style={{ cursor: 'pointer' }} onClick={() => navigate('/projects')}>Projects</span>
                  <ChevronRight size={12} />
                  <span>Details</span>
                </div>
              )}
              <h1 className="header-title">{title}</h1>
            </div>
          </div>

          <div className="header-search">
            <Search size={15} className="header-search-icon" />
            <input
              placeholder="Search tasks... (Enter)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              aria-label="Search tasks"
            />
          </div>

          <div className="header-right">
            <button
              className="theme-toggle"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div style={{ position: 'relative' }} ref={notifRef}>
              <button
                className="btn-icon"
                style={{ position: 'relative' }}
                title="Notifications"
                aria-label="Notifications"
                onClick={() => setShowNotifications((s) => !s)}
              >
                <Bell size={18} />
                {hasAlerts && <span className="notif-dot" />}
              </button>

              {showNotifications && (
                <div className="dropdown-menu" style={{ minWidth: 250, padding: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Task Alerts</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      className="dropdown-item"
                      onClick={() => { setShowNotifications(false); navigate('/tasks'); }}
                    >
                      <AlertTriangle size={15} color="var(--danger)" />
                      <span>Overdue tasks: <strong>{alerts.overdue}</strong></span>
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={() => { setShowNotifications(false); navigate('/calendar'); }}
                    >
                      <Clock size={15} color="var(--warning)" />
                      <span>Due today: <strong>{alerts.dueToday}</strong></span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }} ref={profileRef}>
              <button
                className="user-avatar"
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => setShowProfileMenu((s) => !s)}
                aria-label="User profile menu"
              >
                {initials}
              </button>

              {showProfileMenu && (
                <div className="dropdown-menu">
                  <div style={{ padding: '8px 12px' }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{user?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</div>
                  </div>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item" onClick={() => { setShowProfileMenu(false); navigate('/settings'); }}>
                    <Settings size={15} /> Settings
                  </button>
                  <button className="dropdown-item" onClick={toggleTheme}>
                    {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                    {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                  </button>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item" style={{ color: 'var(--danger)' }} onClick={handleLock}>
                    <Lock size={15} /> Lock Now
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
