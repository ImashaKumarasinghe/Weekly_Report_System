import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import { Sun, Moon, LogOut, LayoutDashboard, FileText, FolderGit2, Presentation, User } from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogoutClick = () => {
    onLogout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="nav-brand">
        📊 WeeklySync
      </div>

      {user && (
        <div className="nav-links">
          {user.role === 'manager' && (
            <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
              <LayoutDashboard size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Dashboard
            </Link>
          )}
          
          <Link to="/reports" className={`nav-link ${isActive('/reports') ? 'active' : ''}`}>
            <FileText size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
            Reports
          </Link>

          {user.role === 'manager' && (
            <Link to="/projects" className={`nav-link ${isActive('/projects') ? 'active' : ''}`}>
              <FolderGit2 size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Projects
            </Link>
          )}

          <Link to="/presentation" className={`nav-link ${isActive('/presentation') ? 'active' : ''}`}>
            <Presentation size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
            Presentation & ERD
          </Link>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button 
          onClick={toggleTheme} 
          className="btn btn-secondary btn-sm"
          title="Toggle Light/Dark Theme"
          style={{ padding: '0.5rem', borderRadius: '50%' }}
        >
          {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <User size={16} />
              <strong>{user.username}</strong> ({user.role === 'manager' ? 'Manager' : 'Member'})
            </span>
            <button onClick={handleLogoutClick} className="btn btn-danger btn-sm" title="Log Out">
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
