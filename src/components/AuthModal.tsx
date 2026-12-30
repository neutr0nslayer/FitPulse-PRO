import React, { useState } from 'react';
import { X, LogIn, UserPlus, Mail, Lock, User as UserIcon, Ruler, Scale, AlertCircle, Sparkles, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UnitSystem } from '../types/health';
import { kgToLbs, lbsToKg } from '../utils/storage';
import { getApiBaseUrl, setApiBaseUrl } from '../utils/api';
import { isMobileAppBuild } from '../utils/localProfiles';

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
  const [unitPreference, setUnitPreference] = useState<UnitSystem>('kg');
  const [startWeight, setStartWeight] = useState('85.0');
  const [targetWeight, setTargetWeight] = useState('75.0');
  const [defaultHeightCm, setDefaultHeightCm] = useState('178');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isOnlineMobile = isMobileAppBuild();
  const [serverUrl, setServerUrl] = useState<string>(() => getApiBaseUrl());

  if (!isOpen) return null;

  const handleUnitChange = (newUnit: UnitSystem) => {
    if (newUnit === unitPreference) return;
    
    // Adjust starting weight and target weight when toggling units
    const currentStart = parseFloat(startWeight);
    if (!isNaN(currentStart) && currentStart > 0) {
      if (newUnit === 'lbs') {
        setStartWeight(kgToLbs(currentStart).toString());
      } else {
        setStartWeight(lbsToKg(currentStart).toString());
      }
    } else {
      setStartWeight(newUnit === 'lbs' ? '185.0' : '85.0');
    }

    const currentTarget = parseFloat(targetWeight);
    if (!isNaN(currentTarget) && currentTarget > 0) {
      if (newUnit === 'lbs') {
        setTargetWeight(kgToLbs(currentTarget).toString());
      } else {
        setTargetWeight(lbsToKg(currentTarget).toString());
      }
    } else {
      setTargetWeight(newUnit === 'lbs' ? '165.0' : '75.0');
    }

    setUnitPreference(newUnit);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (isOnlineMobile) {
        if (!serverUrl.trim()) {
          throw new Error('Please enter your Online Server URL (e.g. http://192.168.1.2:3001).');
        }
        setApiBaseUrl(serverUrl);
      }
      if (mode === 'login') {
        await login({ email, password });
      } else {
        const heightNum = parseFloat(defaultHeightCm) || 178;
        const startWeightNum = parseFloat(startWeight) || (unitPreference === 'lbs' ? 185 : 85);
        const targetWeightNum = parseFloat(targetWeight) || (unitPreference === 'lbs' ? 165 : 75);

        await signup({
          name,
          email,
          password,
          defaultHeightCm: heightNum,
          unitPreference,
          startWeight: startWeightNum,
          targetWeight: targetWeightNum,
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
      if (isOnlineMobile) {
        if (!serverUrl.trim()) {
          throw new Error('Please enter your Online Server URL (e.g. http://192.168.1.2:3001).');
        }
        setApiBaseUrl(serverUrl);
      }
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
        style={{ width: '100%', maxWidth: '480px', padding: '30px', borderRadius: '24px' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {mode === 'login' ? <LogIn size={22} color="#10b981" /> : <UserPlus size={22} color="#06b6d4" />}
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {mode === 'login' ? 'Access your centralized health dashboard' : 'Join FitPulse Pro to track your weight & goals'}
            </p>
          </div>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        {/* Tab Toggle */}
        <div className="pill-selector" style={{ width: '100%', marginBottom: '20px' }}>
          <button
            type="button"
            className={`pill-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setError(null); }}
            style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap' }}
          >
            Log In
          </button>
          <button
            type="button"
            className={`pill-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => { setMode('signup'); setError(null); }}
            style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap' }}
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

        {/* Server URL Config for Online Mobile APK */}
        {isOnlineMobile && (
          <div className="neu-inset-sm" style={{ padding: '10px 12px', marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>
              Online Server URL (API Backend)
            </label>
            <input
              type="url"
              className="form-input"
              placeholder="http://192.168.1.2:3001 or https://your-server.com"
              value={serverUrl}
              onChange={(e) => {
                setServerUrl(e.target.value);
                setApiBaseUrl(e.target.value);
              }}
              style={{ fontSize: '0.82rem', padding: '7px 10px' }}
            />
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
              {/* Unit Preference Selector */}
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <Scale size={14} color="var(--accent)" /> Preferred Unit System
                </label>
                <div className="pill-selector" style={{ width: '100%' }}>
                  <button
                    type="button"
                    className={`pill-btn ${unitPreference === 'kg' ? 'active' : ''}`}
                    onClick={() => handleUnitChange('kg')}
                    style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap' }}
                  >
                    Metric (kg / cm)
                  </button>
                  <button
                    type="button"
                    className={`pill-btn ${unitPreference === 'lbs' ? 'active' : ''}`}
                    onClick={() => handleUnitChange('lbs')}
                    style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap' }}
                  >
                    Imperial (lbs / in)
                  </button>
                </div>
              </div>

              {/* Starting Weight and Height */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Scale size={14} color="#06b6d4" /> Starting Weight ({unitPreference}) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={unitPreference === 'lbs' ? '185.0' : '85.0'}
                    className="form-input"
                    value={startWeight}
                    onChange={e => setStartWeight(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Ruler size={14} color="#f59e0b" /> Height (cm) *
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
              </div>

              {/* Target Goal Weight */}
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <Target size={14} color="#10b981" /> Target Goal Weight ({unitPreference}) (Optional)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder={unitPreference === 'lbs' ? '165.0' : '75.0'}
                  className="form-input"
                  value={targetWeight}
                  onChange={e => setTargetWeight(e.target.value)}
                />
              </div>

              <p style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', marginTop: '-2px' }}>
                * Your starting weight and height initialize your baseline BMI calculations and weight loss trajectory goals.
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
          <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isSubmitting}
              className="btn-secondary"
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.85rem', color: 'var(--accent)' }}
            >
              <Sparkles size={16} /> Try Demo Account (Instant Access)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
