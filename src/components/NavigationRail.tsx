import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  User,
  Syringe,
  Camera,
  History,
  TrendingUp,
  BarChart3,
  Compass,
  Target,
  Layers,
  Flame,
  Ruler,
  HeartPulse,
  CalendarClock,
  Columns2,
  Images,
  Table,
  Award,
  Activity,
  ChevronRight,
  ChevronLeft,
  Plus,
  Download,
  Upload,
  FileText,
  Bell,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Scale,
  Smartphone,
  LogOut,
  Settings,
  Lock,
  WifiOff,
  Cloud,
  RefreshCw,
  Wrench,
  Home,
} from 'lucide-react';
import { ThemeMode, UnitSystem, WeightRecord } from '../types/health';
import { LocalProfile } from '../utils/localProfiles';
import { useAuth } from '../context/AuthContext';

export type MainSectionId = 'home' | 'overview' | 'personal' | 'glp1' | 'photos' | 'history';

export interface SubNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface MainNavConfig {
  id: MainSectionId;
  label: string;
  icon: React.ReactNode;
  subItems: SubNavItem[];
}

/** Single source of truth for Collapsible Icon Navigation */
export const NAV_STRUCTURE: MainNavConfig[] = [
  {
    id: 'home',
    label: 'Home',
    icon: <Home size={18} />,
    subItems: [],
  },
  {
    id: 'overview',
    label: 'Overview',
    icon: <LayoutDashboard size={18} />,
    subItems: [
      { id: 'trend', label: 'Trend Analysis', icon: <TrendingUp size={14} /> },
      { id: 'velocity', label: 'Monthly & Velocity', icon: <BarChart3 size={14} /> },
      { id: 'forecast', label: 'Weight Forecast', icon: <Compass size={14} /> },
    ],
  },
  {
    id: 'personal',
    label: 'Personal',
    icon: <User size={18} />,
    subItems: [
      { id: 'goals', label: 'Goals & KPIs', icon: <Target size={14} /> },
      { id: 'composition', label: 'Body Composition', icon: <Layers size={14} /> },
      { id: 'tdee', label: 'TDEE & Nutrition', icon: <Flame size={14} /> },
      { id: 'measurements', label: 'Measurements', icon: <Ruler size={14} /> },
    ],
  },
  {
    id: 'glp1',
    label: 'GLP-1',
    icon: <Syringe size={18} />,
    subItems: [
      { id: 'shots', label: 'Injection Log', icon: <Syringe size={14} /> },
      { id: 'levels', label: 'Body Levels & Stats', icon: <Activity size={14} /> },
      { id: 'symptoms', label: 'Symptoms', icon: <HeartPulse size={14} /> },
      { id: 'forecast', label: 'Dose Forecast', icon: <CalendarClock size={14} /> },
    ],
  },
  {
    id: 'photos',
    label: 'Photos',
    icon: <Camera size={18} />,
    subItems: [
      { id: 'timeline', label: 'Progress Timeline', icon: <Columns2 size={14} /> },
      { id: 'saved', label: 'Saved Photos', icon: <Images size={14} /> },
    ],
  },
  {
    id: 'history',
    label: 'History',
    icon: <History size={18} />,
    subItems: [
      { id: 'log', label: 'Health Log', icon: <Table size={14} /> },
      { id: 'milestones', label: 'Milestones', icon: <Award size={14} /> },
    ],
  },
];

export function getDefaultSubTab(sectionId: MainSectionId): string {
  const cfg = NAV_STRUCTURE.find((s) => s.id === sectionId);
  return cfg?.subItems[0]?.id || 'trend';
}

/* ---------------- Unified Collapsible Icon Navigation Rail (Desktop & Mobile) ---------------- */
interface NestedSidebarProps {
  activeSection: MainSectionId;
  activeSubTab: string;
  onSelectSection: (section: MainSectionId) => void;
  onSelectSubTab: (section: MainSectionId, subTab: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onCollapse?: () => void;
  onExpand?: () => void;
  unit: UnitSystem;
  onToggleUnit: (u: UnitSystem) => void;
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
  hideHomeNav?: boolean;
  activeLocalProfile?: LocalProfile | null;
  onOpenLocalProfileModal?: () => void;
  onLockProfile?: () => void;
}

export const NestedSidebar: React.FC<NestedSidebarProps> = ({
  activeSection,
  activeSubTab,
  onSelectSection,
  onSelectSubTab,
  isCollapsed,
  onToggleCollapse,
  onCollapse,
  onExpand,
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
  hideHomeNav = false,
  activeLocalProfile = null,
  onOpenLocalProfileModal,
  onLockProfile,
}) => {
  const { user, logout } = useAuth();
  const [expandedSection, setExpandedSection] = useState<string>(activeSection);
  const [settingsExpanded, setSettingsExpanded] = useState<boolean>(false);

  useEffect(() => {
    setExpandedSection(activeSection);
  }, [activeSection]);

  // Collapse on Escape key when expanded on mobile
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCollapsed && window.innerWidth <= 900) {
        onCollapse?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCollapsed, onCollapse]);

  const closeIfMobile = () => {
    if (window.innerWidth <= 900) {
      onCollapse?.();
    }
  };

  const handleExportCsv = () => {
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
    closeIfMobile();
  };

  const handleParentClick = (section: MainNavConfig) => {
    if (section.subItems.length === 0) {
      onSelectSection(section.id);
      closeIfMobile();
      return;
    }
    if (isCollapsed) {
      onExpand?.();
      setExpandedSection(section.id);
      return;
    }
    setExpandedSection((prev) => (prev === section.id ? '' : section.id));
  };

  const handleToolsClick = () => {
    if (isCollapsed) {
      onExpand?.();
      setExpandedSection('tools');
      return;
    }
    setExpandedSection((prev) => (prev === 'tools' ? '' : 'tools'));
  };

  const handleSettingsClick = () => {
    if (isCollapsed) {
      onExpand?.();
      setSettingsExpanded(true);
      return;
    }
    setSettingsExpanded((s) => !s);
  };

  const profileInitial = user?.name
    ? user.name[0].toUpperCase()
    : offlineMobileMode
      ? (activeLocalProfile?.name?.[0] || 'P').toUpperCase()
      : 'G';

  const profileName = user
    ? user.name
    : offlineMobileMode
      ? activeLocalProfile?.name || 'Local Profile'
      : 'Guest Preview';

  const profileRole = user
    ? 'Cloud Sync'
    : offlineMobileMode
      ? 'Offline Local'
      : 'Sign in to sync';

  return (
    <>
      {/* Mobile dim backdrop when icon rail is expanded */}
      <div
        className={`rail-mobile-backdrop ${!isCollapsed ? 'open' : ''}`}
        onClick={() => onCollapse?.()}
        aria-hidden={isCollapsed}
      />

      {/* Unified Floating Collapsible Icon Rail (Desktop & Mobile) */}
      <aside
        className={`collapsible-rail ${isCollapsed ? 'collapsed' : 'expanded'}`}
        aria-label="Main Navigation"
      >
        {/* Top Brand Row */}
        <div className="rail-brand-row">
          <div className="nested-brand-badge" title="FitPulse Pro">
            <Activity size={18} />
          </div>
          {!isCollapsed && (
            <div className="rail-brand-text">
              <div style={{ fontFamily: 'var(--font-primary)', fontWeight: 800, fontSize: '1.02rem', color: 'var(--text-main)', lineHeight: 1.1 }}>
                FitPulse
              </div>
              <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--accent)' }}>
                {offlineMobileMode ? 'Offline Pro' : user ? 'Cloud Pro' : 'Preview'}
              </div>
            </div>
          )}
        </div>

        {/* Quick Add Log Action */}
        <button
          type="button"
          className={`btn-primary rail-add-btn ${isCollapsed ? 'icon-only' : ''}`}
          onClick={() => {
            onOpenAddModal();
            closeIfMobile();
          }}
          title="Add Weight / Health Log"
          aria-label="Add Log"
        >
          <Plus size={17} />
          {!isCollapsed && <span>Add Log</span>}
        </button>

        <div className="rail-divider" />

        {/* Scrollable Primary Navigation Items */}
        <div className="nested-nav-scroll">
          <nav aria-label="Primary Sections" className="nested-nav-group">
            {NAV_STRUCTURE.filter((s) => !(hideHomeNav && s.id === 'home')).map((section) => {
              const isActiveSection = section.id === activeSection;
              const isExpanded = !isCollapsed && expandedSection === section.id;

              return (
                <div key={section.id} className="nested-section-block">
                  <button
                    type="button"
                    className={`nested-parent-btn rail-nav-btn ${isActiveSection ? 'active' : ''} ${isCollapsed ? 'icon-only' : ''}`}
                    onClick={() => handleParentClick(section)}
                    aria-expanded={!isCollapsed && section.subItems.length > 0 ? isExpanded : undefined}
                    title={section.label}
                  >
                    <span className="rail-btn-left">
                      <span className="nested-parent-icon">{section.icon}</span>
                      {!isCollapsed && <span className="rail-btn-label">{section.label}</span>}
                    </span>
                    {!isCollapsed && section.subItems.length > 0 && (
                      <span className={`nested-chevron ${isExpanded ? 'open' : ''}`}>
                        <ChevronRight size={15} />
                      </span>
                    )}
                    {isCollapsed && section.id === 'history' && records.length > 0 && (
                      <span className="rail-mini-dot" />
                    )}
                  </button>

                  {!isCollapsed && section.subItems.length > 0 && (
                    <div className={`nested-accordion ${isExpanded ? 'open' : ''}`}>
                      <div className="nested-accordion-inner">
                        <div className="nested-children-tree">
                          {section.subItems.map((sub) => {
                            const isSubActive = isActiveSection && sub.id === activeSubTab;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                className={`nested-child-btn ${isSubActive ? 'active' : ''}`}
                                onClick={() => {
                                  onSelectSubTab(section.id, sub.id);
                                  closeIfMobile();
                                }}
                                aria-current={isSubActive ? 'page' : undefined}
                              >
                                <span>{sub.label}</span>
                                {section.id === 'history' && sub.id === 'log' && (
                                  <span className="nested-count-pill">{records.length}</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Tools Section */}
            <div className="nested-section-block">
              <button
                type="button"
                className={`nested-parent-btn rail-nav-btn ${!isCollapsed && expandedSection === 'tools' ? 'active' : ''} ${isCollapsed ? 'icon-only' : ''}`}
                onClick={handleToolsClick}
                aria-expanded={!isCollapsed ? expandedSection === 'tools' : undefined}
                title="Tools"
              >
                <span className="rail-btn-left">
                  <span className="nested-parent-icon"><Wrench size={17} /></span>
                  {!isCollapsed && <span className="rail-btn-label">Tools</span>}
                </span>
                {!isCollapsed && (
                  <span className={`nested-chevron ${expandedSection === 'tools' ? 'open' : ''}`}>
                    <ChevronRight size={15} />
                  </span>
                )}
              </button>

              {!isCollapsed && (
                <div className={`nested-accordion ${expandedSection === 'tools' ? 'open' : ''}`}>
                  <div className="nested-accordion-inner">
                    <div className="nested-children-tree">
                      <button
                        type="button"
                        className="nested-child-btn"
                        onClick={() => { onOpenGoalModal(); closeIfMobile(); }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Target size={14} /> Edit Target Goal
                        </span>
                      </button>
                      <button
                        type="button"
                        className="nested-child-btn"
                        onClick={() => { onOpenImportModal(); closeIfMobile(); }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Upload size={14} /> Import CSV
                        </span>
                      </button>
                      <button type="button" className="nested-child-btn" onClick={handleExportCsv}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Download size={14} /> Export CSV
                        </span>
                      </button>
                      <button
                        type="button"
                        className="nested-child-btn"
                        onClick={() => { onOpenClinicianReport(); closeIfMobile(); }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <FileText size={14} /> Clinician Report
                        </span>
                      </button>
                      <button
                        type="button"
                        className="nested-child-btn"
                        onClick={() => { onOpenRemindersModal(); closeIfMobile(); }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Bell size={14} /> Reminders
                        </span>
                      </button>
                      {!hideHomeNav && (
                        <a
                          href="https://github.com/neutr0nslayer/FitPulse-PRO/releases"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="nested-child-btn"
                          style={{ textDecoration: 'none', color: 'var(--accent)' }}
                          onClick={closeIfMobile}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <Download size={14} /> Downloads
                          </span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Bottom Anchored: Settings, User Card, and Collapse/Expand Toggle */}
        <div className="rail-footer">
          {/* Settings */}
          <div className="nested-settings-anchor">
            <button
              type="button"
              className={`nested-parent-btn rail-nav-btn ${!isCollapsed && settingsExpanded ? 'active' : ''} ${isCollapsed ? 'icon-only' : ''}`}
              onClick={handleSettingsClick}
              aria-expanded={!isCollapsed ? settingsExpanded : undefined}
              title="Settings"
            >
              <span className="rail-btn-left">
                <span className="nested-parent-icon"><Settings size={17} /></span>
                {!isCollapsed && <span className="rail-btn-label">Settings</span>}
              </span>
              {!isCollapsed && (
                <span className={`nested-chevron ${settingsExpanded ? 'open' : ''}`}>
                  <ChevronRight size={15} />
                </span>
              )}
            </button>

            {!isCollapsed && (
              <div className={`nested-accordion ${settingsExpanded ? 'open' : ''}`}>
                <div className="nested-accordion-inner">
                  <div className="nested-children-tree">
                    <button
                      type="button"
                      className="nested-child-btn"
                      onClick={() => onToggleUnit(unit === 'kg' ? 'lbs' : 'kg')}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <Scale size={14} /> Units
                      </span>
                      <span className="nested-tool-badge">{unit.toUpperCase()}</span>
                    </button>
                    <button type="button" className="nested-child-btn" onClick={onToggleTheme}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />} Theme
                      </span>
                      <span className="nested-tool-badge">{theme === 'light' ? 'Light' : 'Dark'}</span>
                    </button>
                    <button type="button" className="nested-child-btn" onClick={onTogglePrivacy}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        {privacyMode ? <EyeOff size={14} color="var(--accent)" /> : <Eye size={14} />} Privacy
                      </span>
                      <span className="nested-tool-badge">{privacyMode ? 'On' : 'Off'}</span>
                    </button>
                    {canInstallPwa && (
                      <button
                        type="button"
                        className="nested-child-btn"
                        style={{ color: 'var(--accent)' }}
                        onClick={() => { onInstallPwa(); closeIfMobile(); }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Smartphone size={14} /> Install App
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sync Status Strip (when expanded & needed) */}
          {!isCollapsed && user && (!isOnline || pendingSyncCount > 0 || isSyncing) && (
            <button
              type="button"
              className="nested-sync-strip"
              onClick={() => {
                if (isOnline && pendingSyncCount > 0 && !isSyncing) onSyncNow();
              }}
            >
              {!isOnline ? (
                <>
                  <WifiOff size={13} color="var(--accent-amber)" />
                  <span>Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount} queued)` : ''}</span>
                </>
              ) : isSyncing ? (
                <>
                  <RefreshCw size={13} color="var(--accent)" />
                  <span>Syncing...</span>
                </>
              ) : (
                <>
                  <Cloud size={13} color="var(--accent)" />
                  <span>Sync {pendingSyncCount} pending</span>
                </>
              )}
            </button>
          )}

          {/* User / Profile Card (Unified Offline + Optional Cloud Sync) */}
          <div className={`rail-user-card ${isCollapsed ? 'collapsed' : ''}`}>
            <button
              type="button"
              className="rail-user-main"
              onClick={() => {
                if (offlineMobileMode && onOpenLocalProfileModal) {
                  onOpenLocalProfileModal();
                } else if (user) {
                  onOpenSettingsModal();
                } else {
                  onOpenAuthModal('login');
                }
                closeIfMobile();
              }}
              title={profileName}
            >
              <span className="rail-avatar">{profileInitial}</span>
              {!isCollapsed && (
                <span className="rail-user-meta">
                  <span className="rail-user-name">{profileName}</span>
                  <span className="rail-user-role">{profileRole}</span>
                </span>
              )}
            </button>

            {offlineMobileMode && activeLocalProfile?.pin && onLockProfile && (
              <button
                type="button"
                className="rail-user-action"
                onClick={() => { onLockProfile(); closeIfMobile(); }}
                title="Lock with PIN"
                aria-label="Lock with PIN"
              >
                <Lock size={15} color="var(--accent-amber)" />
              </button>
            )}
            {user ? (
              <button
                type="button"
                className="rail-user-action"
                onClick={() => { logout(); closeIfMobile(); }}
                title="Sign Out of Cloud Sync"
                aria-label="Log Out"
              >
                <LogOut size={15} color="var(--accent-rose)" />
              </button>
            ) : (
              <button
                type="button"
                className="rail-user-action"
                onClick={() => { onOpenAuthModal('login'); closeIfMobile(); }}
                title="Sign In for Cloud Sync"
                aria-label="Sign In for Cloud Sync"
              >
                <Cloud size={15} color="var(--accent)" />
              </button>
            )}
          </div>

          {/* Bottom Collapse / Expand Chevron (> / <) */}
          <button
            type="button"
            className="rail-collapse-toggle"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            aria-label={isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          >
            {isCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
      </aside>
    </>
  );
};
