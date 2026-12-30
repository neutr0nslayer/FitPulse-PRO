import React, { useState } from 'react';
import { User, Lock, Unlock, Plus, Trash2, X, CheckCircle2, Shield } from 'lucide-react';
import { UnitSystem } from '../types/health';
import { LocalProfile } from '../utils/localProfiles';

interface LocalProfileModalProps {
  isOpen: boolean;
  forceCreate?: boolean;
  profiles: LocalProfile[];
  activeProfile: LocalProfile | null;
  onClose: () => void;
  onSelectProfile: (profile: LocalProfile) => void;
  onCreateProfile: (input: {
    name: string;
    heightCm: number;
    unitPreference: UnitSystem;
    startWeight: number;
    targetWeight: number;
    pin?: string;
  }) => void;
  onUpdateProfile: (profile: LocalProfile) => void;
  onDeleteProfile: (id: string) => void;
  onOpenCloudAuth?: () => void;
}

export const LocalProfileModal: React.FC<LocalProfileModalProps> = ({
  isOpen,
  forceCreate = false,
  profiles,
  activeProfile,
  onClose,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onOpenCloudAuth,
}) => {
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>(
    forceCreate || profiles.length === 0 ? 'create' : 'list'
  );

  // Create form state
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<UnitSystem>('kg');
  const [heightCm, setHeightCm] = useState('175');
  const [startWeight, setStartWeight] = useState('85');
  const [targetWeight, setTargetWeight] = useState('75');
  const [usePin, setUsePin] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Edit active profile state
  const [editName, setEditName] = useState(activeProfile?.name || '');
  const [editHeight, setEditHeight] = useState(String(activeProfile?.heightCm || 175));
  const [editPin, setEditPin] = useState(activeProfile?.pin || '');
  const [editUsePin, setEditUsePin] = useState(Boolean(activeProfile?.pin));

  if (!isOpen) return null;

  const handlePinInput = (val: string, setter: (v: string) => void) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 4);
    setter(digitsOnly);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Please enter a profile name.');
      return;
    }
    if (usePin && pin.length !== 4) {
      setError('PIN must be exactly 4 numeric digits (0–9).');
      return;
    }
    onCreateProfile({
      name: name.trim(),
      heightCm: parseFloat(heightCm) || 175,
      unitPreference: unit,
      startWeight: parseFloat(startWeight) || (unit === 'lbs' ? 185 : 85),
      targetWeight: parseFloat(targetWeight) || (unit === 'lbs' ? 165 : 75),
      pin: usePin ? pin : undefined,
    });
    setName('');
    setPin('');
    setUsePin(false);
    setMode('list');
  };

  const openEditMode = () => {
    if (!activeProfile) return;
    setEditName(activeProfile.name);
    setEditHeight(String(activeProfile.heightCm));
    setEditPin(activeProfile.pin || '');
    setEditUsePin(Boolean(activeProfile.pin));
    setError(null);
    setMode('edit');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile) return;
    setError(null);
    if (editUsePin && editPin.length !== 4) {
      setError('PIN must be exactly 4 numeric digits (0–9).');
      return;
    }
    onUpdateProfile({
      ...activeProfile,
      name: editName.trim() || activeProfile.name,
      heightCm: parseFloat(editHeight) || activeProfile.heightCm,
      pin: editUsePin ? editPin : undefined,
    });
    setMode('list');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={() => { if (!forceCreate) onClose(); }}>
      <div
        className="neu-card modal-content"
        style={{ width: '100%', maxWidth: '430px', padding: '24px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={19} color="var(--accent-emerald)" />
              {forceCreate
                ? 'Create Offline Profile'
                : mode === 'create'
                ? 'New Local Profile'
                : mode === 'edit'
                ? 'Profile & PIN Settings'
                : 'Local Profiles'}
            </h2>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              100% offline on this device — no login or internet needed
            </p>
          </div>
          {!forceCreate && (
            <button type="button" className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
              <X size={17} />
            </button>
          )}
        </div>

        {!forceCreate && profiles.length > 0 && (
          <div className="pill-selector" style={{ width: '100%', marginBottom: '16px' }}>
            <button
              type="button"
              className={`pill-btn ${mode === 'list' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => { setMode('list'); setError(null); }}
            >
              Switch ({profiles.length})
            </button>
            <button
              type="button"
              className={`pill-btn ${mode === 'create' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => { setMode('create'); setError(null); }}
            >
              <Plus size={14} /> New
            </button>
            {activeProfile && (
              <button
                type="button"
                className={`pill-btn ${mode === 'edit' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={openEditMode}
              >
                <Shield size={14} /> PIN / Edit
              </button>
            )}
          </div>
        )}

        {error && (
          <div style={{ padding: '9px 12px', borderRadius: '10px', background: 'rgba(225,29,72,0.12)', color: 'var(--accent-rose)', fontSize: '0.82rem', marginBottom: '12px' }}>
            {error}
          </div>
        )}

        {/* Mode 1: Switch Profile List */}
        {mode === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {profiles.map((p) => {
              const isActive = activeProfile?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={isActive ? 'neu-inset-sm' : 'btn-secondary'}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                  }}
                  onClick={() => onSelectProfile(p)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '11px',
                      background: isActive ? 'linear-gradient(135deg, #10b981, #0891b2)' : 'rgba(148,163,184,0.2)',
                      color: isActive ? '#fff' : 'var(--text-main)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                    }}>
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {p.name}
                        {p.pin ? <Lock size={13} color="var(--accent-emerald)" /> : <Unlock size={13} color="var(--text-subtle)" />}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {p.heightCm} cm • {p.unitPreference}{isActive ? ' • Active' : ''}
                      </div>
                    </div>
                  </div>

                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete profile "${p.name}" and its local data?`)) {
                          onDeleteProfile(p.id);
                        }
                      }}
                      style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', padding: '6px' }}
                      title="Delete profile"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Mode 2: Create New Profile */}
        {mode === 'create' && (
          <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Profile Name *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Units</label>
              <div className="pill-selector" style={{ width: '100%' }}>
                <button type="button" className={`pill-btn ${unit === 'kg' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setUnit('kg')}>
                  Metric (kg / cm)
                </button>
                <button type="button" className={`pill-btn ${unit === 'lbs' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setUnit('lbs')}>
                  Imperial (lbs / in)
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Height (cm)</label>
                <input type="number" step="0.5" className="form-input" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Start ({unit})</label>
                <input type="number" step="0.1" className="form-input" value={startWeight} onChange={(e) => setStartWeight(e.target.value)} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Goal ({unit})</label>
                <input type="number" step="0.1" className="form-input" value={targetWeight} onChange={(e) => setTargetWeight(e.target.value)} required />
              </div>
            </div>

            <div className="neu-inset-sm" style={{ padding: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={usePin}
                  onChange={(e) => { setUsePin(e.target.checked); if (!e.target.checked) setPin(''); }}
                  style={{ accentColor: '#10b981', width: '16px', height: '16px' }}
                />
                <Lock size={14} color="var(--accent-emerald)" /> Protect with 4-Digit Numeric PIN (Optional)
              </label>

              {usePin && (
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  className="form-input"
                  placeholder="Enter 4-digit PIN (e.g. 2580)"
                  value={pin}
                  onChange={(e) => handlePinInput(e.target.value, setPin)}
                  style={{ marginTop: '10px', textAlign: 'center', letterSpacing: '0.4em', fontWeight: 700 }}
                />
              )}
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}>
              <CheckCircle2 size={16} /> Create Offline Profile
            </button>
            {onOpenCloudAuth && (
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={onOpenCloudAuth}
              >
                Sign In for Cloud Sync Instead
              </button>
            )}
          </form>
        )}

        {/* Mode 3: Edit Active Profile & PIN */}
        {mode === 'edit' && activeProfile && (
          <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Profile Name</label>
              <input type="text" className="form-input" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Default Height (cm)</label>
              <input type="number" step="0.5" className="form-input" value={editHeight} onChange={(e) => setEditHeight(e.target.value)} required />
            </div>
            <div className="neu-inset-sm" style={{ padding: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={editUsePin}
                  onChange={(e) => { setEditUsePin(e.target.checked); if (!e.target.checked) setEditPin(''); }}
                  style={{ accentColor: '#10b981', width: '16px', height: '16px' }}
                />
                <Lock size={14} color="var(--accent-emerald)" /> Enable 4-Digit Numeric PIN Lock
              </label>
              {editUsePin && (
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  className="form-input"
                  placeholder="4 digits (0–9)"
                  value={editPin}
                  onChange={(e) => handlePinInput(e.target.value, setEditPin)}
                  style={{ marginTop: '10px', textAlign: 'center', letterSpacing: '0.4em', fontWeight: 700 }}
                />
              )}
            </div>
            <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              <CheckCircle2 size={16} /> Save Profile Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
