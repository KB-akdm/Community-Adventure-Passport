/** App.jsx - layout: skip link, nav bar, sync chip, page outlet, floating help assistant. */
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import SyncChip from '../components/SyncChip';
import { NavIcon, Logo } from '../components/NavIcons';
import HelpAssistant from '../features/help/HelpAssistant';
import Onboarding from '../features/help/Onboarding';
import { useLocalState } from '../hooks/useLocalState';
import { useAuth } from '../hooks/useAuth';

const links = [
  ['/', 'Home', 'home', '#ffd84d'],
  ['/explore', 'Explore', 'explore', '#4dd0e1'],
  ['/passport', 'Passport', 'passport', '#ff8a8a'],
  ['/community', 'Community', 'community', '#ff9ec7'],
  ['/reports', 'Reports', 'reports', '#b9a0ff'],
  ['/help', 'Help', 'help', '#8be28b'],
  ['/settings', 'Settings', 'settings', '#ffb86b'],
];

export default function App() {
  const [theme] = useLocalState('theme', 'light');
  const [fontSize] = useLocalState('fontSize', 100);
  const { pathname } = useLocation();
  const { user, cloudEnabled } = useAuth();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.fontSize = `${fontSize}%`;
  }, [theme, fontSize]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <NavLink to="/" className="brand" aria-label="Adventure Passport home">
          <Logo />
          <span>
            Adventure<b>Passport</b>
          </span>
        </NavLink>
        <nav aria-label="Main" className="mainnav">
          {links.map(([to, label, icon, pop]) => (
            <NavLink key={to} to={to} end={to === '/'} style={{ '--pop': pop }}>
              <NavIcon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="top-right">
          <SyncChip />
          <NavLink to="/account" className="account-btn">
            {user ? `👤 ${user.user_metadata?.display_name ?? 'Me'}` : cloudEnabled ? 'Sign in' : '👤 Guest'}
          </NavLink>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div key={pathname} className="page">
          <Outlet />
        </div>
      </main>
      <HelpAssistant />
      <Onboarding />
    </>
  );
}
