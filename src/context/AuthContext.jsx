import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../lib/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [loginOpen, setLoginOpen] = useState(false);
  const [revealToken, setRevealToken] = useState(null); // access token shown once after claiming a username

  const refresh = useCallback(async () => {
    if (!getToken()) return setUser(null);
    try {
      const { user } = await api('/auth/me');
      setUser(user);
    } catch (err) {
      if (err.status === 401) {
        setToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const enter = async (username) => {
    const { user, accessToken } = await api('/auth/enter', { method: 'POST', body: { username }, token: '' });
    setToken(accessToken);
    setUser(user);
    setRevealToken(accessToken);
    setLoginOpen(false);
  };

  const restore = async (username, accessToken) => {
    const { user } = await api('/auth/restore', { method: 'POST', body: { username, accessToken }, token: '' });
    setToken(accessToken.trim());
    setUser(user);
    setLoginOpen(false);
  };

  const rotate = async () => {
    const { accessToken } = await api('/auth/rotate', { method: 'POST' });
    setToken(accessToken);
    setRevealToken(accessToken);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, refresh, enter, restore, rotate, logout, loginOpen, setLoginOpen, revealToken, setRevealToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}
