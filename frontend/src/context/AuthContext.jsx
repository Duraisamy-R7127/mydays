import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('mydays_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);
  const [sessionTimeout, setSessionTimeoutState] = useState(() => {
    const saved = localStorage.getItem('mydays_session_timeout');
    return saved !== null ? Number(saved) : 30;
  });

  useEffect(() => {
    const token = localStorage.getItem('mydays_token');
    if (token) {
      authService.getMe()
        .then((res) => setUser(res.data.data.user))
        .catch(() => {
          localStorage.removeItem('mydays_token');
          localStorage.removeItem('mydays_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setUser(null);
      setLoading(false);
    }
  }, []);

  const unlockWithPin = async (pin) => {
    const res = await authService.verifyPin(pin);
    const { token, user: userData } = res.data.data;
    localStorage.setItem('mydays_token', token);
    localStorage.setItem('mydays_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const lock = useCallback(() => {
    localStorage.removeItem('mydays_token');
    localStorage.removeItem('mydays_user');
    setUser(null);
  }, []);

  const updateUser = (userData) => {
    localStorage.setItem('mydays_user', JSON.stringify(userData));
    setUser(userData);
  };

  const setSessionTimeout = (minutes) => {
    localStorage.setItem('mydays_session_timeout', String(minutes));
    setSessionTimeoutState(Number(minutes));
  };

  useEffect(() => {
    if (!user || !sessionTimeout || sessionTimeout <= 0) return;
    let timer;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        lock();
      }, sessionTimeout * 60 * 1000);
    };
    const events = ['mousedown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [user, sessionTimeout, lock]);

  return (
    <AuthContext.Provider value={{ user, unlockWithPin, lock, logout: lock, updateUser, loading, sessionTimeout, setSessionTimeout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
