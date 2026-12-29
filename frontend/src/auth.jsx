import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api, setSessionEndHandler, tokenStore } from './api.js';
import { browserZone } from './time.js';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(tokenStore.get);
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState(null);
  const [connectionError, setConnectionError] = useState(null);

  /** Called when the server says `deadToken` is over, by socket or by a 401. */
  const endSession = useCallback((payload, deadToken) => {
    const stored = tokenStore.get();
    if (stored && stored !== deadToken) {
      setToken(stored); // another tab of this browser already logged in again
      return;
    }
    tokenStore.clear();
    setToken(null);
    setUser(null);
    // Logging out needs no explanation; anything else does.
    if (payload?.code !== 'SESSION_ENDED') setNotice(payload);
  }, []);

  useEffect(() => setSessionEndHandler(endSession), [endSession]);

  const loadUser = useCallback(async () => {
    setConnectionError(null);
    try {
      setUser((await api('/auth/me')).data.user);
    } catch (err) {
      if (err.status !== 401) setConnectionError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    // Fetching on token change is the external sync this effect exists for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();
    const socket = io({ auth: { token } });
    socket.on('session:ended', (payload) => endSession(payload, token));
    socket.on('connect_error', (err) => err.data?.code && endSession(err.data, token));
    return () => socket.close();
  }, [token, loadUser, endSession]);

  // Follow logins made in other tabs of this browser.
  useEffect(() => {
    const onStorage = ({ key, newValue }) => {
      if (key === tokenStore.key && newValue) {
        setNotice(null);
        setToken(newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(() => ({
    user,
    notice,
    connectionError,
    retry: loadUser,
    loading: Boolean(token) && !user && !connectionError,
    login: async (credentials) => {
      const { data } = await api('/auth/login', { method: 'POST', body: { ...credentials, timezone: browserZone } });
      tokenStore.set(data.token);
      setNotice(null);
      setConnectionError(null);
      setUser(data.user);
      setToken(data.token);
    },
    logout: async () => {
      const current = tokenStore.get();
      await api('/auth/logout', { method: 'POST' });
      endSession({ code: 'SESSION_ENDED' }, current);
    },
    setTimezone: async (timezone) => setUser((await api('/auth/me', { method: 'PATCH', body: { timezone } })).data.user),
  }), [user, notice, connectionError, token, loadUser, endSession]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
