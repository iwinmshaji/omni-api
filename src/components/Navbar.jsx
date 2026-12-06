import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, ChevronDown, Code2, Crown, Home, LogOut, Menu, Moon, Sun, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from './ui.jsx';

const LINKS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/playground', label: 'Playground', icon: Code2 },
  { to: '/docs', label: 'Docs', icon: BookOpen },
  { to: '/pricing', label: 'Pricing', icon: Crown },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User },
];

export default function Navbar({ theme, onToggleTheme }) {
  const { user, logout, setLoginOpen } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => userRef.current && !userRef.current.contains(e.target) && setUserOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="navbar">
      <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
        <Logo size={42} />
        <span className="brand-name">
          Omni<span className="accent">API</span>
        </span>
      </Link>

      <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)}>
            <Icon size={16} /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="nav-actions">
        {user ? (
          <div className="user-chip-wrap" ref={userRef}>
            <button className="user-chip" onClick={() => setUserOpen((o) => !o)} aria-expanded={userOpen}>
              <span className="avatar">{user.username[0].toUpperCase()}</span>
              <span className="user-name">{user.username.toUpperCase()}</span>
              <ChevronDown size={14} />
            </button>
            {userOpen && (
              <div className="dropdown panel">
                <button onClick={() => { setUserOpen(false); navigate('/profile'); }}>
                  <User size={15} /> Profile & keys
                </button>
                <button onClick={() => { setUserOpen(false); navigate('/analytics'); }}>
                  <BarChart3 size={15} /> Analytics
                </button>
                <button onClick={() => { setUserOpen(false); logout(); navigate('/'); }}>
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button className="user-chip" onClick={() => setLoginOpen(true)}>
            <span className="avatar">
              <User size={14} />
            </span>
            <span className="user-name">Guest</span>
          </button>
        )}
        <button className="icon-btn" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <button className="icon-btn menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}
