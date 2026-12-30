import React, { useState } from 'react';
import { Bell, X, CheckCircle2, Send } from 'lucide-react';
import { ReminderSettings } from '../types/health';

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  reminders: ReminderSettings;
  onSaveReminders: (next: ReminderSettings) => void;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const RemindersModal: React.FC<RemindersModalProps> = ({
  isOpen,
  onClose,
  reminders,
  onSaveReminders,
}) => {
  const [draft, setDraft] = useState<ReminderSettings>(reminders);
  const [permStatus, setPermStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  if (!isOpen) return null;

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') {
      setPermStatus('unsupported');
      return;
    }
    const res = await Notification.requestPermission();
    setPermStatus(res);
  };

  const sendTestNotification = async () => {
    if (typeof Notification === 'undefined') {
      alert('Notifications are not supported in this browser.');
      return;
    }
    if (Notification.permission !== 'granted') {
      const res = await Notification.requestPermission();
      setPermStatus(res);
      if (res !== 'granted') return;
    }

    const title = 'FitPulse Pro Reminder';
    const body = 'Time for your weekly GLP-1 shot & morning weigh-in check!';
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.showNotification) {
        await reg.showNotification(title, { body, icon: '/icons/icon-192.png' });
        return;
      }
    } catch {
      // fallback to window Notification
    }
    new Notification(title, { body, icon: '/icons/icon-192.png' });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveReminders(draft);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-card modal-content" style={{ width: '100%', maxWidth: '460px', padding: '26px', borderRadius: '22px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={20} color="#10b981" /> PWA Reminders &amp; Notifications
          </h2>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{
          padding: '10px 14px',
          borderRadius: '12px',
          background: permStatus === 'granted' ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
          color: permStatus === 'granted' ? '#10b981' : '#f59e0b',
          fontSize: '0.82rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}>
          <span>
            Notification Permission: <strong style={{ textTransform: 'capitalize' }}>{permStatus}</strong>
          </span>
          {permStatus !== 'granted' && permStatus !== 'unsupported' && (
            <button type="button" className="btn-secondary" style={{ fontSize: '0.75rem', padding: '4px 10px' }} onClick={requestPermission}>
              Enable
            </button>
          )}
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              style={{ accentColor: '#10b981', width: '16px', height: '16px' }}
            />
            <span>Enable Weekly Shot-Day Reminder</span>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Shot Day</label>
              <select
                className="form-input"
                value={draft.shotDayOfWeek}
                onChange={(e) => setDraft({ ...draft, shotDayOfWeek: parseInt(e.target.value, 10) })}
              >
                {DAYS.map((day, idx) => (
                  <option key={day} value={idx}>{day}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Shot Time</label>
              <input
                type="time"
                className="form-input"
                value={draft.shotTime}
                onChange={(e) => setDraft({ ...draft, shotTime: e.target.value })}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer', marginTop: '4px' }}>
            <input
              type="checkbox"
              checked={draft.weighInEnabled}
              onChange={(e) => setDraft({ ...draft, weighInEnabled: e.target.checked })}
              style={{ accentColor: '#06b6d4', width: '16px', height: '16px' }}
            />
            <span>Enable Daily Weigh-In Reminder</span>
          </label>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Weigh-In Time</label>
            <input
              type="time"
              className="form-input"
              value={draft.weighInTime}
              onChange={(e) => setDraft({ ...draft, weighInTime: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <button type="button" className="btn-secondary" onClick={sendTestNotification} style={{ flex: 1, justifyContent: 'center' }}>
              <Send size={15} /> Test Alert
            </button>
            <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
              <CheckCircle2 size={15} /> Save Reminders
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
