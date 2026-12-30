import React, { useState, useEffect } from 'react';
import { X, Settings, Ruler, Scale, User as UserIcon, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UnitSystem } from '../types/health';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUnit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentUnit,
  onUnitChange,
}) => {
  const { user, updateUserSettings } = useAuth();

  const [name, setName] = useState('');
  const [defaultHeightCm, setDefaultHeightCm] = useState('178');
  const [unitPreference, setUnitPreference] = useState<UnitSystem>('kg');

  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setDefaultHeightCm(user.defaultHeightCm ? user.defaultHeightCm.toString() : '178');
      setUnitPreference(user.unitPreference || currentUnit);
    }
  }, [user, currentUnit, isOpen]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    const heightVal = parseFloat(defaultHeightCm);
    if (isNaN(heightVal) || heightVal <= 0) {
      setErrorMsg('Please enter a valid default height.');
      setIsSaving(false);
      return;
    }

    try {
      const updated = await updateUserSettings({
        name,
        defaultHeightCm: heightVal,
        unitPreference,
      });

      if (unitPreference !== currentUnit) {
        onUnitChange(unitPreference);
      }

      setSuccessMsg('Settings updated successfully!');
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="glass-card modal-content"
        style={{ width: '100%', maxWidth: '460px', padding: '28px', borderRadius: '24px' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={20} color="#06b6d4" /> User Settings & Preferences
          </h2>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        {/* Feedback badges */}
        {successMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#10b981',
            fontSize: '0.85rem',
            marginBottom: '16px'
          }}>
            <Check size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            color: '#f43f5e',
            fontSize: '0.85rem',
            marginBottom: '16px'
          }}>
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* User Account Info */}
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <UserIcon size={14} color="#10b981" /> Display Name
            </label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
              Email Address (Read-only)
            </label>
            <input
              type="text"
              className="form-input"
              value={user.email}
              disabled
              style={{ opacity: 0.6, cursor: 'not-allowed' }}
            />
          </div>

          {/* Default Height Option */}
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Ruler size={14} color="#f59e0b" /> Default Height (cm)
            </label>
            <input
              type="number"
              step="0.5"
              className="form-input"
              value={defaultHeightCm}
              onChange={e => setDefaultHeightCm(e.target.value)}
              required
            />
            <p style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', marginTop: '4px' }}>
              Used to calculate BMI automatically when entering weight logs. (178 cm = 5 ft 10 in)
            </p>
          </div>

          {/* Unit System Preference */}
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Scale size={14} color="#06b6d4" /> Weight Unit Preference
            </label>
            <div className="pill-selector">
              <button
                type="button"
                className={`pill-btn ${unitPreference === 'kg' ? 'active' : ''}`}
                onClick={() => setUnitPreference('kg')}
                style={{ flex: 1, textAlign: 'center' }}
              >
                Metric (kg, cm)
              </button>
              <button
                type="button"
                className={`pill-btn ${unitPreference === 'lbs' ? 'active' : ''}`}
                onClick={() => setUnitPreference('lbs')}
                style={{ flex: 1, textAlign: 'center' }}
              >
                Imperial (lbs, in)
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
