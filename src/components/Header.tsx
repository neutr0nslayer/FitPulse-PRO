import React, { useRef } from 'react';
import {
  Activity,
  Plus,
  Target,
  Download,
  Upload,
  User as UserIcon,
  LogOut,
  Settings,
  LogIn,
  Ruler,
  WifiOff,
  Cloud,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { parseSamsungCsv } from '../utils/csvParser';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  unit: UnitSystem;
  onToggleUnit: (unit: UnitSystem) => void;
  onOpenAddModal: () => void;
  onOpenGoalModal: () => void;
  onOpenAuthModal: (mode: 'login' | 'signup') => void;
  onOpenSettingsModal: () => void;
  records: WeightRecord[];
  onImportRecords: (newRecords: WeightRecord[]) => void;
  isOnline: boolean;
  isSyncing: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  unit,
  onToggleUnit,
  onOpenAddModal,
  onOpenGoalModal,
  onOpenAuthModal,
  onOpenSettingsModal,
  records,
  onImportRecords,
  isOnline,
  isSyncing,
  pendingSyncCount,
  onSyncNow,
  canInstallPwa,
  onInstallPwa,
}) => {
  const { user, logout } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportCsv = () => {
    if (records.length === 0) {
      alert('No weight records available to export.');
      return;
    }

    const headers = ['start_time', 'weight', 'height', 'body_fat', 'muscle_mass', 'total_body_water', 'comment'];
    const rows = records.map(r => [
      r.startTime,
      r.weight,
      r.height || '',
      r.bodyFat || '',
      r.muscleMass || '',
      r.totalBodyWater || '',
      `"${(r.comment || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fitpulse_records_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const parsed = parseSamsungCsv(content);
        if (parsed.length > 0) {
          onImportRecords(parsed);
          alert(`Successfully imported ${parsed.length} health records to your centralized account!`);
        } else {
          alert('Could not parse CSV file. Please ensure it is a valid weight CSV export.');
        }
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  return (
    <header className="glass-card header-container" style={{ padding: '16px 24px', marginBottom: '24px', borderRadius: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>

        {/* Brand / Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.35)',
            flexShrink: 0
          }}>
            <Activity size={24} color="#ffffff" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              FitPulse <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '2px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981' }}>PRO</span>
            </h1>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Centralized Health & Weight Analytics</p>
          </div>
        </div>

        {/* User Profile Bar / Auth Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }} className="header-actions">

          {/* PWA Online / Offline & Sync Status Pill */}
          <button
            type="button"
            onClick={() => { if (isOnline && pendingSyncCount > 0 && !isSyncing) onSyncNow(); }}
            title={
              !isOnline
                ? 'Offline mode — changes are saved locally and will sync automatically when back online'
                : isSyncing
                ? 'Syncing offline changes to server...'
                : pendingSyncCount > 0
                ? 'Click to sync pending changes now'
                : 'Connected and synced'
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 11px',
              borderRadius: '10px',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: isOnline && pendingSyncCount > 0 && !isSyncing ? 'pointer' : 'default',
              border: !isOnline
                ? '1px solid rgba(245, 158, 11, 0.4)'
                : pendingSyncCount > 0 || isSyncing
                ? '1px solid rgba(6, 182, 212, 0.4)'
                : '1px solid rgba(16, 185, 129, 0.3)',
              background: !isOnline
                ? 'rgba(245, 158, 11, 0.14)'
                : pendingSyncCount > 0 || isSyncing
                ? 'rgba(6, 182, 212, 0.14)'
                : 'rgba(16, 185, 129, 0.1)',
              color: !isOnline
                ? '#fbbf24'
                : pendingSyncCount > 0 || isSyncing
                ? '#22d3ee'
                : '#10b981',
            }}
          >
            {!isOnline ? (
              <>
                <WifiOff size={14} />
                <span>Offline{pendingSyncCount > 0 ? ` • ${pendingSyncCount} queued` : ''}</span>
              </>
            ) : isSyncing ? (
              <>
                <RefreshCw size={14} />
                <span>Syncing...</span>
              </>
            ) : pendingSyncCount > 0 ? (
              <>
                <RefreshCw size={14} />
                <span>Sync {pendingSyncCount}</span>
              </>
            ) : (
              <>
                <Cloud size={14} />
                <span>{user ? 'Synced' : 'Online'}</span>
              </>
            )}
          </button>

          {/* Install PWA Button (when installable) */}
          {canInstallPwa && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onInstallPwa}
              title="Install FitPulse Pro as an offline app"
              style={{ borderColor: 'rgba(16, 185, 129, 0.4)', color: '#10b981' }}
            >
              <Smartphone size={15} /> <span className="btn-label">Install</span>
            </button>
          )}

          {/* Unit Toggle */}
          <div className="pill-selector" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
            <button
              className={`pill-btn ${unit === 'lbs' ? 'active' : ''}`}
              onClick={() => onToggleUnit('lbs')}
              title="Imperial (lbs, in)"
            >
              lbs
            </button>
            <button
              className={`pill-btn ${unit === 'kg' ? 'active' : ''}`}
              onClick={() => onToggleUnit('kg')}
              title="Metric (kg, cm)"
            >
              kg
            </button>
          </div>

          {/* Set Goal button */}
          <button className="btn-secondary" onClick={onOpenGoalModal} title="Set Target Goal">
            <Target size={16} color="#06b6d4" /> <span className="btn-label">Goal</span>
          </button>

          {/* Export CSV button */}
          <button className="btn-secondary" onClick={handleExportCsv} title="Export CSV Data">
            <Download size={16} /> <span className="btn-label">Export</span>
          </button>

          {/* Import CSV button */}
          <button className="btn-secondary" onClick={() => fileInputRef.current?.click()} title="Import CSV File">
            <Upload size={16} /> <span className="btn-label">Import</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".csv"
            style={{ display: 'none' }}
          />

          {/* Add Entry Primary Button */}
          <button className="btn-primary" onClick={onOpenAddModal}>
            <Plus size={18} /> <span>Add Log</span>
          </button>

          {/* User Profile Pill / Auth Button */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '6px' }}>
              <div
                onClick={onOpenSettingsModal}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                title="Click to edit user preferences & default height"
              >
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: '0.75rem',
                  fontWeight: 700
                }}>
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#fff', lineHeight: 1.1 }}>
                    {user.name.split(' ')[0]}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Ruler size={10} /> {user.defaultHeightCm} cm
                  </div>
                </div>
              </div>

              <button
                className="btn-secondary"
                onClick={onOpenSettingsModal}
                style={{ padding: '8px', borderRadius: '10px' }}
                title="User Settings"
              >
                <Settings size={16} color="#9ca3af" />
              </button>

              <button
                className="btn-secondary"
                onClick={logout}
                style={{ padding: '8px', borderRadius: '10px', color: '#f43f5e' }}
                title="Log Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '6px' }}>
              <button className="btn-secondary" onClick={() => onOpenAuthModal('login')}>
                <LogIn size={15} /> Log In
              </button>
              <button className="btn-primary" onClick={() => onOpenAuthModal('signup')}>
                <UserIcon size={15} /> Sign Up
              </button>
            </div>
          )}

        </div>

      </div>
    </header>
  );
};
