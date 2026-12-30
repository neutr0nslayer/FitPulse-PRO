import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Plus,
  Target,
  Download,
  Upload,
  LogOut,
  Settings,
  LogIn,
  WifiOff,
  Cloud,
  RefreshCw,
  Smartphone,
  FileText,
  Bell,
  Sun,
  Moon,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Scale,
  User as UserIcon,
  Lock,
  ChevronDown,
  Menu,
} from 'lucide-react';
import { ThemeMode, UnitSystem, WeightRecord } from '../types/health';
import { LocalProfile } from '../utils/localProfiles';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  unit: UnitSystem;
  onToggleUnit: (unit: UnitSystem) => void;
  onOpenAddModal: () => void;
  onOpenGoalModal: () => void;
  onOpenAuthModal: (mode: 'login' | 'signup') => void;
  onOpenSettingsModal: () => void;
  onOpenImportModal: () => void;
  onOpenRemindersModal: () => void;
  onOpenClinicianReport: () => void;
  records: WeightRecord[];
  isOnline: boolean;
  isSyncing: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  offlineMobileMode?: boolean;
  activeLocalProfile?: LocalProfile | null;
  onOpenLocalProfileModal?: () => void;
  onLockProfile?: () => void;
  activeSectionLabel: string;
  activeSubTabLabel?: string;
  onOpenMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  unit,
  onToggleUnit,
  onOpenAddModal,
  onOpenGoalModal,
  onOpenAuthModal,
  onOpenSettingsModal,
  onOpenImportModal,
  onOpenRemindersModal,
  onOpenClinicianReport,
  records,
  isOnline,
  isSyncing,
  pendingSyncCount,
  onSyncNow,
  canInstallPwa,
  onInstallPwa,
  theme,
  onToggleTheme,
  privacyMode,
  onTogglePrivacy,
  offlineMobileMode = false,
  activeLocalProfile = null,
  onOpenLocalProfileModal,
  onLockProfile,
  activeSectionLabel,
  activeSubTabLabel,
  onOpenMobileMenu,
}) => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const dateRangeLabel = useMemo(() => {
    if (records.length === 0) return null;
    const sorted = [...records].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
    const fmt = (s: string) => {
      const d = new Date(s.replace(' ', 'T'));
      if (isNaN(d.getTime())) return s.slice(0, 10);
      return d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
    };
    const first = fmt(sorted[0].startTime);
    const last = fmt(sorted[sorted.length - 1].startTime);
    return first === last ? `${first} • ${records.length} logs` : `${first} – ${last} • ${records.length} logs`;
  }, [records]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleExportCsv = () => {
    setMenuOpen(false);
    if (records.length === 0) {
      alert('No weight records available to export.');
      return;
    }

    const headers = ['start_time', 'weight', 'height', 'body_fat', 'muscle_mass', 'total_body_water', 'comment'];
    const rows = records.map((r) => [
      r.startTime,
      r.weight,
      r.height || '',
      r.bodyFat || '',
      r.muscleMass || '',
      r.totalBodyWater || '',
      `"${(r.comment || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fitpulse_records_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <header className="app-header-sticky">
      <div className="app-header-bar">
        {/* LEFT SECTION — Mobile Menu + Brand Identity */}
        <div className="header-brand-group">
          {onOpenMobileMenu && (
            <button
              type="button"
              className="btn-secondary mobile-menu-btn"
              onClick={onOpenMobileMenu}
              aria-label="Open Navigation Menu"
            >
              <Menu size={19} />
            </button>
          )}
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--btn-primary-text)',
              flexShrink: 0,
            }}
          >
            <Activity size={18} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
              FitPulse
            </h1>
            {offlineMobileMode ? (
              <span
                className="neu-inset-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '3px 8px',
                  fontSize: '0.67rem',
                  fontWeight: 700,
                  color: 'var(--accent)',
                }}
              >
                Offline
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (isOnline && pendingSyncCount > 0 && !isSyncing) onSyncNow();
                }}
                className="neu-inset-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 8px',
                  fontSize: '0.67rem',
                  fontWeight: 700,
                  cursor: isOnline && pendingSyncCount > 0 && !isSyncing ? 'pointer' : 'default',
                  color: !isOnline
                    ? 'var(--accent-amber)'
                    : pendingSyncCount > 0 || isSyncing
                    ? 'var(--accent-cyan)'
                    : 'var(--accent)',
                }}
                title={
                  !isOnline
                    ? 'Offline — changes will sync when reconnected'
                    : pendingSyncCount > 0
                    ? 'Click to sync pending changes'
                    : 'Connected'
                }
              >
                {!isOnline ? (
                  <>
                    <WifiOff size={11} /> Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
                  </>
                ) : isSyncing ? (
                  <>
                    <RefreshCw size={11} /> Syncing
                  </>
                ) : pendingSyncCount > 0 ? (
                  <>
                    <RefreshCw size={11} /> Sync {pendingSyncCount}
                  </>
                ) : (
                  <>
                    <Cloud size={11} /> {user ? 'Synced' : 'Preview'}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* MIDDLE SECTION — Live Contextual Breadcrumb & Date Range */}
        <div className="header-context-group" aria-label="Current Section">
          <div className="header-breadcrumb">
            <span className="header-breadcrumb-section">{activeSectionLabel}</span>
            {activeSubTabLabel && (
              <>
                <span className="header-breadcrumb-sep">/</span>
                <span className="header-breadcrumb-sub">{activeSubTabLabel}</span>
              </>
            )}
          </div>
          {dateRangeLabel && (
            <span className="header-context-meta">{dateRangeLabel}</span>
          )}
        </div>

        {/* RIGHT SECTION — Application Actions */}
        <div className="header-actions-group">
          <button className="btn-primary" onClick={onOpenAddModal}>
            <Plus size={16} /> <span>Add Log</span>
          </button>

          {/* Grouped Tools Dropdown */}
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              title="Tools & Preferences"
            >
              <SlidersHorizontal size={15} />
              <span className="btn-label">Tools</span>
              <ChevronDown size={14} style={{ opacity: 0.7 }} />
            </button>

            {menuOpen && (
              <div className="neu-dropdown">
                <div className="neu-dropdown-section">Tracking &amp; Goals</div>
                <button
                  type="button"
                  className="neu-dropdown-item"
                  onClick={() => onToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Scale size={15} color="var(--accent)" /> Unit System
                  </span>
                  <strong style={{ color: 'var(--accent)', fontSize: '0.76rem' }}>
                    {unit === 'kg' ? 'Metric (kg)' : 'Imperial (lbs)'}
                  </strong>
                </button>

                <button
                  type="button"
                  className="neu-dropdown-item"
                  onClick={() => { setMenuOpen(false); onOpenGoalModal(); }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Target size={15} color="var(--accent-cyan)" /> Edit Weight Goal
                  </span>
                </button>

                <button
                  type="button"
                  className="neu-dropdown-item"
                  onClick={() => { setMenuOpen(false); onOpenRemindersModal(); }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Bell size={15} color="var(--accent-amber)" /> Shot &amp; Weigh Reminders
                  </span>
                </button>

                <div className="neu-dropdown-divider" />
                <div className="neu-dropdown-section">Data &amp; Reports</div>

                <button
                  type="button"
                  className="neu-dropdown-item"
                  onClick={() => { setMenuOpen(false); onOpenClinicianReport(); }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={15} color="var(--accent)" /> Clinician PDF Report
                  </span>
                </button>

                <button
                  type="button"
                  className="neu-dropdown-item"
                  onClick={() => { setMenuOpen(false); onOpenImportModal(); }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Upload size={15} color="var(--text-muted)" /> Smart CSV Import
                  </span>
                </button>

                <button type="button" className="neu-dropdown-item" onClick={handleExportCsv}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Download size={15} color="var(--text-muted)" /> Export CSV
                  </span>
                </button>

                <div className="neu-dropdown-divider" />
                <div className="neu-dropdown-section">Appearance &amp; App</div>

                <button type="button" className="neu-dropdown-item" onClick={onToggleTheme}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {theme === 'light' ? <Moon size={15} color="var(--accent-violet)" /> : <Sun size={15} color="var(--accent-amber)" />}
                    Theme
                  </span>
                  <strong style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {theme === 'light' ? 'Soft Light' : 'Dark Emerald'}
                  </strong>
                </button>

                <button type="button" className="neu-dropdown-item" onClick={onTogglePrivacy}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {privacyMode ? <EyeOff size={15} color="var(--accent)" /> : <Eye size={15} color="var(--text-muted)" />}
                    Privacy Blur
                  </span>
                  <strong style={{ fontSize: '0.76rem', color: privacyMode ? 'var(--accent)' : 'var(--text-muted)' }}>
                    {privacyMode ? 'On' : 'Off'}
                  </strong>
                </button>

                {canInstallPwa && (
                  <button
                    type="button"
                    className="neu-dropdown-item"
                    onClick={() => { setMenuOpen(false); onInstallPwa(); }}
                    style={{ color: 'var(--accent)', fontWeight: 700 }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Smartphone size={15} /> Install Offline App
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Account / Offline Local Profile */}
          {offlineMobileMode ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={onOpenLocalProfileModal}
                title="Switch Profile or Edit 4-Digit PIN"
              >
                <UserIcon size={15} color="var(--accent)" />
                <span className="btn-label">{activeLocalProfile?.name.split(' ')[0] || 'Profile'}</span>
              </button>
              {activeLocalProfile?.pin && onLockProfile && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onLockProfile}
                  style={{ padding: '8px 10px', color: 'var(--accent-amber)' }}
                  title="Lock Profile with PIN"
                >
                  <Lock size={15} />
                </button>
              )}
            </div>
          ) : user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={onOpenSettingsModal}
                title="Profile & Settings"
              >
                <Settings size={15} />
                <span className="btn-label">{user.name.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={logout}
                style={{ padding: '8px 10px', color: 'var(--accent-rose)' }}
                title="Log Out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button type="button" className="btn-secondary" onClick={() => onOpenAuthModal('login')}>
              <LogIn size={15} /> <span className="btn-label">Log In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
