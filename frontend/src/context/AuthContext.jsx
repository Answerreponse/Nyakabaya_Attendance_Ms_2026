import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService.js';
import { TOKEN_KEY } from '../api/client.js';

const AuthContext = createContext(null);
const IDLE_TIMEOUT_MS = 10 * 60 * 1000;
const PING_INTERVAL_MS = 60 * 1000;
const ACTIVITY_KEY = 'nyakabaya:last-activity';
const PING_KEY = 'nyakabaya:last-ping';

function readStoredTime(key, fallback) {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        setLoading(false);
        return;
      }
      try {
        const currentUser = await authService.me();
        if (!cancelled) {
          setUser(currentUser);
          setToken(storedToken);
        }
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  useEffect(() => {
    const handler = () => clearSession();
    window.addEventListener('nyakabaya:unauthorized', handler);
    return () => window.removeEventListener('nyakabaya:unauthorized', handler);
  }, [clearSession]);

  const login = useCallback(async (identifier, password) => {
    const data = await authService.login(identifier, password);
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    localStorage.setItem(PING_KEY, String(Date.now()));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {}
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    if (!token || loading) return undefined;

    let timer;
    let lastActivity = readStoredTime(ACTIVITY_KEY, Date.now());
    let lastPersist = 0;
    let lastPing = readStoredTime(PING_KEY, 0);
    localStorage.setItem(ACTIVITY_KEY, String(lastActivity));

    const schedule = () => {
      window.clearTimeout(timer);
      const remaining = IDLE_TIMEOUT_MS - (Date.now() - lastActivity);
      if (remaining <= 0) {
        logout();
        return;
      }
      timer = window.setTimeout(() => {
        logout();
      }, remaining);
    };

    const keepAlive = () => {
      const now = Date.now();
      lastPing = readStoredTime(PING_KEY, lastPing);
      if (now - lastPing < PING_INTERVAL_MS) return;
      lastPing = now;
      localStorage.setItem(PING_KEY, String(now));
      authService.ping().catch(() => {});
    };

    const onActivity = () => {
      const now = Date.now();
      lastActivity = now;
      if (now - lastPersist >= 1000) {
        localStorage.setItem(ACTIVITY_KEY, String(now));
        lastPersist = now;
      }
      keepAlive();
      schedule();
    };

    const onStorage = (event) => {
      if (event.key !== ACTIVITY_KEY || !event.newValue) return;
      const value = Number(event.newValue);
      if (!Number.isFinite(value)) return;
      lastActivity = value;
      schedule();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      lastActivity = readStoredTime(ACTIVITY_KEY, lastActivity);
      onActivity();
    };

    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove', 'scroll'];
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true, capture: true }));
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();

    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, onActivity, { capture: true }));
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [token, loading, logout]);

  const refreshUser = useCallback(async () => {
    const currentUser = await authService.me();
    setUser(currentUser);
    return currentUser;
  }, []);

  const updateUser = useCallback((updated) => {
    setUser((current) => (current ? { ...current, ...updated } : updated));
  }, []);

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role === 'administrator') return true;
      if (Array.isArray(permission)) {
        return permission.some((item) => user.permissions?.includes(item));
      }
      return Boolean(user.permissions?.includes(permission));
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'administrator',
      login,
      logout,
      refreshUser,
      updateUser,
      hasPermission,
      clearSession,
    }),
    [user, token, loading, login, logout, refreshUser, updateUser, hasPermission, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

export default AuthContext;
