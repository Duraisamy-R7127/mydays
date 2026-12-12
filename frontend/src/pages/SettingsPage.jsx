import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Sun, Moon, Download, Upload, Sparkles, Trash2, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { authService, exportService, sampleService } from '../services';
import { downloadBlob } from '../utils/helpers';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function SettingsPage() {
  const { user, updateUser, lock, sessionTimeout, setSessionTimeout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });
  const [pins, setPins] = useState({ currentPin: '', newPin: '', confirmPin: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [confirmClearSample, setConfirmClearSample] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profile.name.trim() || !profile.email.trim()) return toast('Name and email are required', 'error');
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profile);
      updateUser(res.data.data.user);
      toast('Profile updated', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePinChange = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pins.currentPin) || !/^\d{4}$/.test(pins.newPin)) {
      return toast('PIN must be exactly 4 digits', 'error');
    }
    if (pins.newPin !== pins.confirmPin) return toast('New PINs do not match', 'error');
    setSavingPin(true);
    try {
      await authService.changePin({ currentPin: pins.currentPin, newPin: pins.newPin });
      setPins({ currentPin: '', newPin: '', confirmPin: '' });
      toast('PIN updated successfully', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to change PIN', 'error');
    } finally {
      setSavingPin(false);
    }
  };

  const handleExport = async (fn, filename) => {
    try {
      const res = await fn();
      downloadBlob(res.data, filename);
      toast(`Downloaded ${filename}`, 'success');
    } catch {
      toast(`Failed to export ${filename}`, 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await exportService.importBackup(json);
      toast(res.data.message || 'Backup restored', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Invalid backup JSON file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSample = async (create) => {
    try {
      const res = create ? await sampleService.create() : await sampleService.delete();
      toast(res.data.message, create ? 'success' : 'info');
    } catch (err) {
      toast(err.response?.data?.message || 'Sample action failed', 'error');
    }
  };

  const handleLockNow = () => {
    lock();
    navigate('/unlock');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Settings</h1>
      </div>

      <form className="card" onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <User size={18} color="var(--accent)" />
          <h3 style={{ fontSize: 16 }}>Profile Information</h3>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} required />
          </div>
        </div>
        <div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="var(--accent)" />
            <h3 style={{ fontSize: 16 }}>Security & PIN Lock</h3>
          </div>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLockNow}>
            <Lock size={14} /> Lock Now
          </button>
        </div>

        <div className="form-group" style={{ maxWidth: 280 }}>
          <label className="form-label">Auto-Lock Session Timeout</label>
          <select value={sessionTimeout} onChange={(e) => setSessionTimeout(Number(e.target.value))}>
            <option value={0}>Never</option>
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={60}>60 minutes</option>
          </select>
        </div>

        <form onSubmit={handlePinChange} style={{ display: 'flex', flexDirection: 'column', gap: 14, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Change 4-Digit PIN</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Current PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                value={pins.currentPin}
                onChange={(e) => setPins((p) => ({ ...p, currentPin: e.target.value.replace(/\D/g, '') }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">New PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                value={pins.newPin}
                onChange={(e) => setPins((p) => ({ ...p, newPin: e.target.value.replace(/\D/g, '') }))}
                required
              />
            </div>
          </div>
          <div className="form-group" style={{ maxWidth: 374 }}>
            <label className="form-label">Confirm New PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={pins.confirmPin}
              onChange={(e) => setPins((p) => ({ ...p, confirmPin: e.target.value.replace(/\D/g, '') }))}
              required
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingPin}>
              {savingPin ? 'Updating...' : 'Update PIN'}
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 16 }}>Appearance</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Current theme: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
        </button>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ fontSize: 16 }}>Export & Backup</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport(exportService.exportTasksCSV, 'tasks.csv')}>
            <Download size={14} /> Export Tasks CSV
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport(exportService.exportProjectsCSV, 'projects.csv')}>
            <Download size={14} /> Export Projects CSV
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport(exportService.exportBackup, 'mydays-backup.json')}>
            <Download size={14} /> Export JSON Backup
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Restore JSON Backup
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImportFile} style={{ display: 'none' }} />
        </div>
      </div>

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 16 }}>Sample Data</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Add or remove sample tasks and projects for exploration</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => handleSample(true)}>
            <Sparkles size={14} /> Load Sample Data
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => setConfirmClearSample(true)}>
            <Trash2 size={14} /> Clear Sample Data
          </button>
        </div>
      </div>

      {confirmClearSample && (
        <ConfirmDialog
          title="Clear Sample Data"
          message="This will remove all sample tasks and projects while keeping your own records untouched."
          confirmLabel="Clear Sample Data"
          onConfirm={() => { setConfirmClearSample(false); handleSample(false); }}
          onClose={() => setConfirmClearSample(false)}
        />
      )}
    </div>
  );
}
