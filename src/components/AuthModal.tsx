import React, { useState } from 'react';
import { X, LogIn, UserPlus, Mail, Lock, User as UserIcon, Ruler, Scale, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UnitSystem } from '../types/health';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login' }) => {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultHeightCm, setDefaultHeightCm] = useState('178');
  const [unitPreference, setUnitPreference] = useState<UnitSystem>('kg');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await signup({
          name,
          email,
          password,
          defaultHeightCm: parseFloat(defaultHeightCm) || 178,
          unitPreference
        });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email: 'demo@fitpulse.pro', password: 'password123' });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="glass-card modal-content"
        style={{ width: '100%', maxWidth: '440px', padding: '30px', borderRadius: '24px' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {mode === 'login' ? <LogIn size={22} color="#10b981" /> : <UserPlus size={22} color="#06b6d4" />}
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {mode === 'login' ? 'Access your centralized health dashboard' : 'Join FitPulse Pro to sync & track weight'}
            </p>
          </div>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        {/* Tab Toggle */}
        <div className="pill-selector" style={{ marginBottom: '20px' }}>
          <button
            className={`pill-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setError(null); }}
            style={{ flex: 1, textAlign: 'center' }}
          >
            Log In
          </button>
          <button
            className={`pill-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => { setMode('signup'); setError(null); }}
            style={{ flex: 1, textAlign: 'center' }}
          >
            Sign Up
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            color: '#f43f5e',
            fontSize: '0.82rem',
            marginBottom: '16px'
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'signup' && (
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <UserIcon size={14} color="#10b981" /> Full Name
              </label>
              <input
                type="text"
                placeholder="e.g. Alex Morgan"
                className="form-input"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Mail size={14} color="#06b6d4" /> Email Address
            </label>
            <input
              type="email"
              placeholder="e.g. alex@example.com"
              className="form-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Lock size={14} color="#8b5cf6" /> Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              className="form-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          {mode === 'signup' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Ruler size={14} color="#f59e0b" /> Default Height (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="178"
                    className="form-input"
                    value={defaultHeightCm}
                    onChange={e => setDefaultHeightCm(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Scale size={14} color="#10b981" /> Default Unit
                  </label>
                  <select
                    className="form-input"
                    value={unitPreference}
                    onChange={e => setUnitPreference(e.target.value as UnitSystem)}
                    style={{ height: '42px' }}
                  >
                    <option value="kg" style={{ background: '#090d16', color: '#fff' }}>Metric (kg/cm)</option>
                    <option value="lbs" style={{ background: '#090d16', color: '#fff' }}>Imperial (lbs/in)</option>
                  </select>
                </div>
              </div>

              <p style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', marginTop: '-4px' }}>
                * Your default height will automatically populate new weigh-in logs for accurate BMI tracking.
              </p>
            </>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={isSubmitting}
            style={{ width: '100%', justifyContent: 'center', marginTop: '10px', padding: '12px' }}
          >
            {isSubmitting ? 'Processing...' : mode === 'login' ? 'Log In to Dashboard' : 'Create Free Account'}
          </button>
        </form>

        {/* Demo Account Quick Access */}
        {mode === 'login' && (
          <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isSubmitting}
              className="btn-secondary"
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.85rem', color: '#06b6d4', background: 'rgba(6, 182, 212, 0.1)' }}
            >
              <Sparkles size={16} /> Try Demo Account (Instant Access)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
