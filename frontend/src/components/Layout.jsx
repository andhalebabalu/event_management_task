import { useMemo } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth.jsx';
import { zoneOptions } from '../time.js';
import { useToast } from '../toast.jsx';

export function Layout() {
  const { user, logout, setTimezone } = useAuth();
  const toast = useToast();
  const zones = useMemo(() => zoneOptions(user.timezone), [user.timezone]);
  const attempt = (action) => action().catch((err) => err.status !== 401 && toast(err.message, 'error'));

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand"><img src="/icon.svg" alt="" width="30" height="30" />Eventboard</NavLink>
          <nav aria-label="Main">
            <NavLink to="/" end>Events</NavLink>
            <NavLink to="/mine">My events</NavLink>
            {user.role === 'admin' && (
              <>
                <NavLink to="/admin/events">Manage events</NavLink>
                <NavLink to="/admin/categories">Categories</NavLink>
              </>
            )}
          </nav>
          <div className="account">
            <label className="zone-picker">
              <span>Times shown in</span>
              <select value={user.timezone} onChange={(e) => attempt(() => setTimezone(e.target.value))}>
                {zones.map(({ zone, label }) => <option key={zone} value={zone}>{label}</option>)}
              </select>
            </label>
            <span className="account-name">{user.name}</span>
            <button type="button" className="button quiet" onClick={() => attempt(logout)}>Log out</button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}><Outlet /></main>
    </>
  );
}
