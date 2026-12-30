import React from 'react';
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
} from 'lucide-react';

export type MainSectionId = 'overview' | 'personal' | 'glp1' | 'photos' | 'history';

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

export const NAV_STRUCTURE: MainNavConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: <LayoutDashboard size={20} />,
    subItems: [
      { id: 'trend', label: 'Trend Analysis', icon: <TrendingUp size={15} /> },
      { id: 'velocity', label: 'Monthly & Velocity', icon: <BarChart3 size={15} /> },
      { id: 'forecast', label: '1.5-Yr Forecast', icon: <Compass size={15} /> },
    ],
  },
  {
    id: 'personal',
    label: 'Personal',
    icon: <User size={20} />,
    subItems: [
      { id: 'goals', label: 'Goals & KPIs', icon: <Target size={15} /> },
      { id: 'composition', label: 'Body Composition', icon: <Layers size={15} /> },
      { id: 'tdee', label: 'TDEE & Nutrition', icon: <Flame size={15} /> },
      { id: 'measurements', label: 'Measurements', icon: <Ruler size={15} /> },
    ],
  },
  {
    id: 'glp1',
    label: 'GLP-1',
    icon: <Syringe size={20} />,
    subItems: [
      { id: 'shots', label: 'Injection Log', icon: <Syringe size={15} /> },
      { id: 'symptoms', label: 'Symptoms', icon: <HeartPulse size={15} /> },
      { id: 'dose', label: 'Dose Upgrade', icon: <CalendarClock size={15} /> },
    ],
  },
  {
    id: 'photos',
    label: 'Photos',
    icon: <Camera size={20} />,
    subItems: [
      { id: 'timeline', label: 'Progress Timeline', icon: <Columns2 size={15} /> },
      { id: 'saved', label: 'Saved Photos', icon: <Images size={15} /> },
    ],
  },
  {
    id: 'history',
    label: 'History',
    icon: <History size={20} />,
    subItems: [
      { id: 'log', label: 'Health Log', icon: <Table size={15} /> },
      { id: 'milestones', label: 'Weight Summary', icon: <Award size={15} /> },
    ],
  },
];

export function getDefaultSubTab(section: MainSectionId): string {
  const found = NAV_STRUCTURE.find((s) => s.id === section);
  return found?.subItems[0]?.id || 'trend';
}

interface NavigationRailProps {
  activeSection: MainSectionId;
  activeSubTab: string;
  onSelectSection: (section: MainSectionId) => void;
  onSelectSubTab: (subTab: string) => void;
}

export const NavigationRail: React.FC<NavigationRailProps> = ({
  activeSection,
  activeSubTab,
  onSelectSection,
  onSelectSubTab,
}) => {
  const currentConfig = NAV_STRUCTURE.find((s) => s.id === activeSection) || NAV_STRUCTURE[0];

  return (
    <>
      {/* Fixed Primary Vertical Sidebar (Desktop & Tablet) */}
      <nav className="nav-primary-fixed" aria-label="Main Navigation">
        {NAV_STRUCTURE.map((item) => {
          const isActive = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-primary-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectSection(item.id)}
              title={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="nav-primary-icon">{item.icon}</span>
              <span className="nav-primary-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Fixed Contextual Secondary Vertical Sidebar (Desktop) */}
      <aside className="nav-secondary-fixed" aria-label={`${currentConfig.label} Sub-navigation`}>
        <div className="nav-secondary-heading">{currentConfig.label}</div>
        <div className="nav-secondary-list">
          {currentConfig.subItems.map((sub) => {
            const isActive = sub.id === activeSubTab;
            return (
              <button
                key={sub.id}
                type="button"
                className={`nav-secondary-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectSubTab(sub.id)}
                title={sub.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="nav-secondary-icon">{sub.icon}</span>
                <span>{sub.label}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav className="nav-mobile-bottom" aria-label="Mobile Navigation">
        {NAV_STRUCTURE.map((item) => {
          const isActive = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-mobile-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectSection(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

interface CompactSubNavBarProps {
  activeSection: MainSectionId;
  activeSubTab: string;
  onSelectSubTab: (subTab: string) => void;
}

/** Shown on Tablet & Mobile where the fixed secondary sidebar collapses */
export const CompactSubNavBar: React.FC<CompactSubNavBarProps> = ({
  activeSection,
  activeSubTab,
  onSelectSubTab,
}) => {
  const currentConfig = NAV_STRUCTURE.find((s) => s.id === activeSection) || NAV_STRUCTURE[0];

  return (
    <div className="nav-secondary-compact">
      <div className="pill-selector" style={{ width: '100%', overflowX: 'auto' }}>
        {currentConfig.subItems.map((sub) => (
          <button
            key={sub.id}
            type="button"
            className={`pill-btn ${sub.id === activeSubTab ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap' }}
            onClick={() => onSelectSubTab(sub.id)}
          >
            {sub.icon}
            <span>{sub.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
