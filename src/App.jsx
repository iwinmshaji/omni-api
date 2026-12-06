import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import UsernameModal from './components/UsernameModal.jsx';
import TokenRevealModal from './components/TokenRevealModal.jsx';
import RequireUser from './components/RequireUser.jsx';
import Home from './pages/Home.jsx';
import Playground from './pages/Playground.jsx';
import Docs from './pages/Docs.jsx';
import Pricing from './pages/Pricing.jsx';
import Analytics from './pages/Analytics.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

const THEME_KEY = 'omni_theme';

export default function App() {
  const { pathname, hash } = useLocation();
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className={`app ${pathname === '/' ? 'is-home' : ''}`}>
      <div className="app-bg" aria-hidden="true" />
      <Navbar theme={theme} onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/playground" element={<RequireUser title="AI Playground"><Playground /></RequireUser>} />
          <Route path="/analytics" element={<RequireUser title="Usage Analytics"><Analytics /></RequireUser>} />
          <Route path="/profile" element={<RequireUser title="Your Profile"><Profile /></RequireUser>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <UsernameModal />
      <TokenRevealModal />
    </div>
  );
}
