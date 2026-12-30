import React, { useState } from 'react';
import { Lock, Delete, Users } from 'lucide-react';
import { LocalProfile } from '../utils/localProfiles';

interface PinLockScreenProps {
  profile: LocalProfile;
  onUnlock: () => void;
  onSwitchProfile?: () => void;
  hasOtherProfiles?: boolean;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  profile,
  onUnlock,
  onSwitchProfile,
  hasOtherProfiles,
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (d: string) => {
    if (entered.length >= 4) return;
    setError(false);
    const next = entered + d;
    setEntered(next);
    if (next.length === 4) {
      if (next === profile.pin) {
        setTimeout(() => {
          setEntered('');
          onUnlock();
        }, 120);
      } else {
        setError(true);
        setTimeout(() => setEntered(''), 420);
      }
    }
  };

  const handleBackspace = () => {
    setError(false);
    setEntered((prev) => prev.slice(0, -1));
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'var(--bg-surface)',
      }}
    >
      <div
        className="neu-card"
        style={{
          width: '100%',
          maxWidth: '340px',
          padding: '28px 24px',
          textAlign: 'center',
        }}
      >
        <div
          className="neu-inset-sm"
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '18px',
            margin: '0 auto 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-emerald)',
          }}
        >
          <Lock size={24} />
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
          {profile.name}
        </h2>
        <p style={{ fontSize: '0.82rem', color: error ? 'var(--accent-rose)' : 'var(--text-muted)', marginTop: '4px', marginBottom: '22px' }}>
          {error ? 'Incorrect PIN — try again' : 'Enter your 4-digit PIN to unlock'}
        </p>

        {/* 4 PIN Dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginBottom: '26px' }}>
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={filled ? '' : 'neu-inset-sm'}
                style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  background: filled
                    ? error
                      ? 'var(--accent-rose)'
                      : 'var(--accent-emerald)'
                    : 'var(--bg-surface)',
                  transition: 'all 0.15s ease',
                }}
              />
            );
          })}
        </div>

        {/* Numeric Keypad */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', maxWidth: '250px', margin: '0 auto' }}>
          {digits.map((d) => (
            <button
              key={d}
              type="button"
              className="btn-secondary"
              onClick={() => handleDigit(d)}
              style={{
                height: '56px',
                borderRadius: '18px',
                justifyContent: 'center',
                fontSize: '1.25rem',
                fontWeight: 700,
              }}
            >
              {d}
            </button>
          ))}

          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setEntered(''); setError(false); }}
            style={{ height: '56px', borderRadius: '18px', justifyContent: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}
          >
            Clear
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleDigit('0')}
            style={{ height: '56px', borderRadius: '18px', justifyContent: 'center', fontSize: '1.25rem', fontWeight: 700 }}
          >
            0
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleBackspace}
            style={{ height: '56px', borderRadius: '18px', justifyContent: 'center' }}
            aria-label="Backspace"
          >
            <Delete size={20} />
          </button>
        </div>

        {hasOtherProfiles && onSwitchProfile && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onSwitchProfile}
            style={{ marginTop: '22px', width: '100%', justifyContent: 'center', fontSize: '0.82rem' }}
          >
            <Users size={15} /> Switch Profile
          </button>
        )}
      </div>
    </div>
  );
};
