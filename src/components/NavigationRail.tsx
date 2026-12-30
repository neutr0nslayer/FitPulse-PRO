import React, { useEffect, useRef, useState } from 'react';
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
  X,
  MoreHorizontal,
  Activity,
  ChevronRight,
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
  LogIn,
  LogOut,
  Settings,
  Lock,
  WifiOff,
  Cloud,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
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

/** Single source of truth for Nested Sidebar & Mobile Navigation */
export const NAV_STRUCTURE: MainNavConfig[] = [
  {
    id: 'home',
    label: 'Home',
    icon: <Home size={17} />,
    subItems: [],
  },
  {
    id: 'overview',
    label: 'Overview',
    icon: <LayoutDashboard size={17} />,
    subItems: [
      { id: 'trend', label: 'Trend Analysis', icon: <TrendingUp size={14} /> },
      { id: 'velocity', label: 'Monthly & Velocity', icon: <BarChart3 size={14} /> },
      { id: 'forecast', label: 'Weight Forecast', icon: <Compass size={14} /> },
    ],
  },
  {
    id: 'personal',
    label: 'Personal',
    icon: <User size={17} />,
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
    icon: <Syringe size={17} />,
    subItems: [
      { id: 'shots', label: 'Injection Log', icon: <Syringe size={14} /> },
      { id: 'symptoms', label: 'Symptoms', icon: <HeartPulse size={14} /> },
      { id: 'dose', label: 'Dose Upgrade', icon: <CalendarClock size={14} /> },
    ],
  },
  {
    id: 'photos',
    label: 'Photos',
    icon: <Camera size={17} />,
    subItems: [
      { id: 'timeline', label: 'Progress Timeline', icon: <Columns2 size={14} /> },
      { id: 'saved', label: 'Saved Photos', icon: <Images size={14} /> },
    ],
  },
  {
    id: 'history',
    label: 'History',
    icon: <History size={17} />,
    subItems: [
      { id: 'log', label: 'Health Log', icon: <Table size={14} /> },
      { id: 'milestones', label: 'Weight Summary', icon: <Award size={14} /> },
    ],
  },
];

export function getDefaultSubTab(section: MainSectionId): string {
  const found = NAV_STRUCTURE.find((s) => s.id === section);
  return found?.subItems[0]?.id || 'trend';
}

export interface NestedSidebarProps {
  activeSection: MainSectionId;
  activeSubTab: string;
  onSelectSection: (section: MainSectionId) => void;
  onSelectSubTab: (section: MainSectionId, subTab: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  // Actions moved from persistent header into sidebar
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
  isMobileOpen,
  onCloseMobile,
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

  // Lock body scroll & Escape key when mobile drawer is open
  useEffect(() => {
    if (!isMobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isMobileOpen, onCloseMobile]);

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
    onCloseMobile();
  };

  // Clicking a parent section title ONLY expands/collapses its accordion — unless it has no subItems (like Home)
  const handleParentClick = (section: MainNavConfig) => {
    if (section.subItems.length === 0) {
      onSelectSection(section.id);
      onCloseMobile();
      return;
    }
    setExpandedSection((prev) => (prev === section.id ? '' : section.id));
  };

  const sidebarContent = (isDrawer: boolean) => (
    <div className="nested-sidebar-inner">
      {/* Brand Row + Collapse / Close Button */}
      <div className="nested-sidebar-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="nested-brand-badge">
            <Activity size={18} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontFamily: 'var(--font-primary)', fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-main)', lineHeight: 1.1 }}>
              FitPulse
            </span>
            <span style={{ fontSize: '0.67rem', fontWeight: 600, color: 'var(--accent)' }}>
              {offlineMobileMode ? 'Offline' : user ? 'Cloud Sync' : 'Preview'}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="nested-icon-btn"
          onClick={isDrawer ? onCloseMobile : onToggleCollapse}
          title={isDrawer ? 'Close menu' : isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isDrawer ? 'Close menu' : isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isDrawer ? <X size={17} /> : isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      {/* Primary CTA: Add Log */}
      <button
        type="button"
        className="btn-primary"
        onClick={() => { onOpenAddModal(); onCloseMobile(); }}
        style={{ width: '100%', justifyContent: 'center', marginBottom: !isDrawer && isCollapsed ? '0' : '18px' }}
      >
        <Plus size={16} /> <span>Add Log</span>
      </button>

      {/* Main Nested Navigation Tree (hidden when desktop sidebar is collapsed) */}
      {(isDrawer || !isCollapsed) && (
      <>
      <div className="nested-nav-scroll">
        <nav aria-label="Main Navigation" className="nested-nav-group">
          {NAV_STRUCTURE.filter((s) => !(hideHomeNav && s.id === 'home')).map((section) => {
            const isActiveSection = section.id === activeSection;
            const isExpanded = expandedSection === section.id;

            return (
              <div key={section.id} className="nested-section-block">
                <button
                  type="button"
                  className={`nested-parent-btn ${isActiveSection ? 'active' : ''}`}
                  onClick={() => handleParentClick(section)}
                  aria-expanded={section.subItems.length > 0 ? isExpanded : undefined}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <span className="nested-parent-icon">{section.icon}</span>
                    <span>{section.label}</span>
                  </span>
                  {section.subItems.length > 0 && (
                    <span className={`nested-chevron ${isExpanded ? 'open' : ''}`}>
                      <ChevronRight size={15} />
                    </span>
                  )}
                </button>

                {section.subItems.length > 0 && (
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
                              onCloseMobile();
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

          {/* TOOLS — Normal expandable section just like History */}
          <div className="nested-section-block">
            <button
              type="button"
              className={`nested-parent-btn ${expandedSection === 'tools' ? 'active' : ''}`}
              onClick={() => setExpandedSection((prev) => (prev === 'tools' ? '' : 'tools'))}
              aria-expanded={expandedSection === 'tools'}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <span className="nested-parent-icon"><Wrench size={17} /></span>
                <span>Tools</span>
              </span>
              <span className={`nested-chevron ${expandedSection === 'tools' ? 'open' : ''}`}>
                <ChevronRight size={15} />
              </span>
            </button>

            <div className={`nested-accordion ${expandedSection === 'tools' ? 'open' : ''}`}>
              <div className="nested-accordion-inner">
                <div className="nested-children-tree">
                  <button
                    type="button"
                    className="nested-child-btn"
                    onClick={() => { onOpenGoalModal(); onCloseMobile(); }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Target size={14} color="var(--accent)" /> Weight Goal
                    </span>
                  </button>
                  <button
                    type="button"
                    className="nested-child-btn"
                    onClick={() => { onOpenClinicianReport(); onCloseMobile(); }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <FileText size={14} color="var(--accent-cyan)" /> Clinician Report
                    </span>
                  </button>
                  <button
                    type="button"
                    className="nested-child-btn"
                    onClick={() => { onOpenRemindersModal(); onCloseMobile(); }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Bell size={14} color="var(--accent-amber)" /> Reminders
                    </span>
                  </button>
                  <button
                    type="button"
                    className="nested-child-btn"
                    onClick={() => { onOpenImportModal(); onCloseMobile(); }}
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
                  <a
                    href="https://github.com/neutr0nslayer/FitPulse-PRO/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nested-child-btn"
                    style={{ textDecoration: 'none', color: 'var(--accent)' }}
                    onClick={onCloseMobile}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Download size={14} /> Downloads
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>

      {/* Bottom Anchored SETTINGS (right before Login / Account) */}
      <div className="nested-sidebar-footer">
        <div className="nested-settings-anchor">
          <button
            type="button"
            className={`nested-parent-btn ${settingsExpanded ? 'active' : ''}`}
            onClick={() => setSettingsExpanded((s) => !s)}
            aria-expanded={settingsExpanded}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <span className="nested-parent-icon"><Settings size={17} /></span>
              <span>Settings</span>
            </span>
            <span className={`nested-chevron ${settingsExpanded ? 'open' : ''}`}>
              <ChevronRight size={15} />
            </span>
          </button>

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
                    onClick={() => { onInstallPwa(); onCloseMobile(); }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Smartphone size={14} /> Install App
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        {!offlineMobileMode && (!isOnline || pendingSyncCount > 0 || isSyncing) && (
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

        {offlineMobileMode ? (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1, justifyContent: 'flex-start', padding: '8px 10px' }}
              onClick={() => { onOpenLocalProfileModal?.(); onCloseMobile(); }}
            >
              <User size={15} color="var(--accent)" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeLocalProfile?.name || 'Profile'}
              </span>
            </button>
            {activeLocalProfile?.pin && onLockProfile && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '8px 10px', color: 'var(--accent-amber)' }}
                onClick={() => { onLockProfile(); onCloseMobile(); }}
                title="Lock with PIN"
              >
                <Lock size={15} />
              </button>
            )}
          </div>
        ) : user ? (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1, justifyContent: 'flex-start', padding: '8px 10px' }}
              onClick={() => { onOpenSettingsModal(); onCloseMobile(); }}
            >
              <Settings size={15} color="var(--accent)" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name.split(' ')[0]}
              </span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '8px 10px', color: 'var(--accent-rose)' }}
              onClick={() => { logout(); onCloseMobile(); }}
              title="Log Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => { onOpenAuthModal('login'); onCloseMobile(); }}
          >
            <LogIn size={15} color="var(--accent)" /> <span>Log In / Sign Up</span>
          </button>
        )}
      </div>
      </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Collapsible Nested Sidebar */}
      <aside className={`nested-sidebar-desktop ${isCollapsed ? 'collapsed' : ''}`} aria-label="Sidebar Navigation">
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      <div
        className={`mobile-drawer-backdrop ${isMobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden={!isMobileOpen}
      >
        <aside
          className={`mobile-drawer-panel ${isMobileOpen ? 'open' : ''}`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          {sidebarContent(true)}
        </aside>
      </div>
    </>
  );
};

/* ---------------- Mobile Horizontal Secondary Tabs ---------------- */
interface MobileSecondaryTabsProps {
  activeSection: MainSectionId;
  activeSubTab: string;
  onSelectSubTab: (subTab: string) => void;
}

export const MobileSecondaryTabs: React.FC<MobileSecondaryTabsProps> = ({
  activeSection,
  activeSubTab,
  onSelectSubTab,
}) => {
  const currentConfig = NAV_STRUCTURE.find((s) => s.id === activeSection) || NAV_STRUCTURE[0];
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeSection, activeSubTab]);

  if (currentConfig.subItems.length === 0) return null;

  return (
    <div className="mobile-secondary-bar" role="tablist" aria-label={`${currentConfig.label} Subsections`}>
      <div className="mobile-secondary-track">
        {currentConfig.subItems.map((sub) => {
          const isActive = sub.id === activeSubTab;
          return (
            <button
              key={sub.id}
              ref={isActive ? activeRef : null}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`mobile-secondary-tab ${isActive ? 'active' : ''}`}
              onClick={() => onSelectSubTab(sub.id)}
            >
              {sub.icon}
              <span>{sub.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- Mobile Bottom Navigation (Overview | Personal | GLP-1 | More) ---------------- */
interface MobileBottomNavigationProps {
  activeSection: MainSectionId;
  onSelectSection: (section: MainSectionId) => void;
  onOpenMore: () => void;
}

export const MobileBottomNavigation: React.FC<MobileBottomNavigationProps> = ({
  activeSection,
  onSelectSection,
  onOpenMore,
}) => {
  const primaryThree = NAV_STRUCTURE.filter((n) => n.id !== 'home').slice(0, 3); // Overview, Personal, GLP-1
  const isMoreActive = activeSection === 'home' || activeSection === 'photos' || activeSection === 'history';

  return (
    <nav className="nav-mobile-bottom" aria-label="Mobile Quick Navigation">
      {primaryThree.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`nav-mobile-btn ${item.id === activeSection ? 'active' : ''}`}
          onClick={() => onSelectSection(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
      <button
        type="button"
        className={`nav-mobile-btn ${isMoreActive ? 'active' : ''}`}
        onClick={onOpenMore}
        aria-label="More Navigation Options"
      >
        <MoreHorizontal size={19} />
        <span>More</span>
      </button>
    </nav>
  );
};
