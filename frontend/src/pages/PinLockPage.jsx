import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Delete, Lock, Unlock, Shield, Zap,
  CheckCircle2, FolderKanban, Calendar, BarChart2, Sun, Moon, Heart
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import '../styles/pinlock.css';

const PIN_LENGTH = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'delete', '0', 'clear'];

const FEATURES = [
  { icon: CheckCircle2, label: 'Manage Tasks' },
  { icon: FolderKanban, label: 'Track Projects' },
  { icon: Calendar, label: 'Smart Calendar' },
  { icon: BarChart2, label: 'View Reports' },
];

export default function PinLockPage() {
  const { unlockWithPin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [pressedKey, setPressedKey] = useState(null);

  const flashKey = (key) => {
    setPressedKey(key);
    setTimeout(() => setPressedKey(null), 140);
  };

  const submitPin = useCallback(async (code) => {
    if (code.length !== PIN_LENGTH || verifying) return;
    setVerifying(true);
    setError('');
    try {
      await unlockWithPin(code);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const status = err.response?.status;
      if (status === 400 || status === 401) {
        setError(err.response?.data?.message || 'Incorrect PIN. Please try again.');
      } else if (!err.response) {
        setError('Cannot connect to server. Check VITE_API_URL and CORS (CLIENT_URL).');
      } else {
        setError(err.response?.data?.message || `Server error (${status}). Please try again.`);
      }
      setShaking(true);
      setPin('');
      setTimeout(() => setShaking(false), 400);
    } finally {
      setVerifying(false);
    }
  }, [unlockWithPin, navigate, verifying]);

  const handleDigit = useCallback((digit) => {
    if (verifying) return;
    flashKey(digit);
    setError('');
    setPin((prev) => {
      if (prev.length >= PIN_LENGTH) return prev;
      const next = prev + digit;
      if (next.length === PIN_LENGTH) {
        submitPin(next);
      }
      return next;
    });
  }, [verifying, submitPin]);

  const handleDelete = useCallback(() => {
    if (verifying) return;
    flashKey('delete');
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }, [verifying]);

  const handleClear = useCallback(() => {
    if (verifying) return;
    flashKey('clear');
    setError('');
    setPin('');
  }, [verifying]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' && pin.length === PIN_LENGTH) {
        e.preventDefault();
        submitPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleDelete, handleClear, submitPin, pin]);

  const isReady = pin.length === PIN_LENGTH;

  return (
    <div className="pin-screen">
      <div className="pin-bg-image" aria-hidden="true" />
      <div className="pin-bg-overlay" aria-hidden="true" />

      <header className="pin-topbar">
        <div className="pin-brand-row">
          <div className="pin-logo">MD</div>
          <span className="pin-brand-name">MY-DAYS</span>
        </div>

        <button
          type="button"
          className="pin-theme-pill"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <Sun size={15} style={{ opacity: theme === 'light' ? 1 : 0.45 }} />
          <Moon size={15} style={{ opacity: theme === 'dark' ? 1 : 0.45 }} />
        </button>
      </header>

      <main className="pin-main">
        <section className="pin-hero">
          <div className="pin-hero-pill">
            <Zap size={13} color="#FACC15" />
            Your Productivity Partner
          </div>

          <h1 className="pin-hero-title">
            Plan Better.
            <span>Live Smarter.</span>
          </h1>

          <p className="pin-hero-desc">
            Organize your tasks, manage projects, and achieve your goals with MY-DAYS.
          </p>

          <div className="pin-features">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="pin-feature-tile">
                <div className="pin-feature-icon">
                  <Icon size={17} />
                </div>
                <span className="pin-feature-label">{label}</span>
              </div>
            ))}
          </div>

          <div className="pin-hero-tagline">Your day. Your goals. Your progress.</div>
        </section>

        <section className="pin-card-wrap">
          <div className="pin-card">
            <div className="pin-shield-row">
              <span className="pin-shield-line" />
              <div className="pin-shield-icon">
                <Shield size={22} />
              </div>
              <span className="pin-shield-line" />
            </div>

            <h2 className="pin-card-title">Welcome Back!</h2>
            <p className="pin-card-sub">Enter your PIN to unlock MY-DAYS</p>

            <div className={`pin-dots ${shaking ? 'shake' : ''}`} aria-label="PIN progress">
              {Array.from({ length: PIN_LENGTH }).map((_, i) => {
                const isFilled = i < pin.length;
                const isActiveSlot = i === pin.length && !error;
                return (
                  <span
                    key={i}
                    className={`pin-dot ${isFilled ? 'filled' : ''} ${isActiveSlot ? 'active-slot' : ''} ${error ? 'error' : ''}`}
                  />
                );
              })}
            </div>

            <div className="pin-error" role="alert">{error}</div>

            <div className="pin-keypad">
              {KEYS.map((k) => {
                if (k === 'delete') {
                  return (
                    <button
                      key={k}
                      type="button"
                      className={`pin-key action ${pressedKey === k ? 'pressed' : ''}`}
                      onClick={handleDelete}
                      disabled={verifying || pin.length === 0}
                      aria-label="Delete last digit"
                    >
                      <Delete size={17} />
                    </button>
                  );
                }
                if (k === 'clear') {
                  return (
                    <button
                      key={k}
                      type="button"
                      className={`pin-key action ${pressedKey === k ? 'pressed' : ''}`}
                      onClick={handleClear}
                      disabled={verifying || pin.length === 0}
                    >
                      Clear
                    </button>
                  );
                }
                return (
                  <button
                    key={k}
                    type="button"
                    className={`pin-key ${pressedKey === k ? 'pressed' : ''}`}
                    onClick={() => handleDigit(k)}
                    disabled={verifying}
                  >
                    {k}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="pin-unlock-btn"
              onClick={() => submitPin(pin)}
              disabled={verifying || !isReady}
            >
              {isReady ? <Unlock size={15} /> : <Lock size={15} />}
              {verifying ? 'UNLOCKING...' : 'UNLOCK MY-DAYS'}
            </button>

            <div className="pin-card-footer">Secure • Private • Productive</div>
          </div>
        </section>
      </main>

      <footer className="pin-bottombar">
        <div className="pin-brand-row">
          <div className="pin-logo" style={{ width: 26, height: 26, fontSize: 11, borderRadius: 7 }}>MD</div>
          <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#FACC15', fontSize: 13 }}>MY-DAYS</span>
        </div>

        <div className="pin-bottom-links">
          <span>Build better habits</span>
          <span>|</span>
          <span>Stay organized</span>
          <span>|</span>
          <span>Be more productive</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span>Made with</span>
          <Heart size={12} color="#A855F7" fill="#A855F7" />
          <span>for your productivity</span>
        </div>
      </footer>
    </div>
  );
}
