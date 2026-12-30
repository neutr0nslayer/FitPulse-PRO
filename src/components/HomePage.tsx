import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  TrendingDown,
  Compass,
  Syringe,
  Dumbbell,
  Camera,
  Smartphone,
  LogIn,
  UserPlus,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  HardDrive,
  WifiOff,
  RefreshCw,
  Lock,
  CheckCircle2,
  BarChart3,
  Layers,
  Download,
} from 'lucide-react';
import { ThemeMode } from '../types/health';

interface HomePageProps {
  isAuthenticated: boolean;
  standalone?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onEnterDemoPreview?: () => void;
  onGoToDashboard?: () => void;
}

const APK_RELEASES_URL = 'https://github.com/neutr0nslayer/FitPulse-PRO/releases';

type ShowcaseKey = 'overview' | 'analytics' | 'forecast' | 'glp1' | 'photos';

interface ShowcaseItem {
  id: ShowcaseKey;
  label: string;
  eyebrow: string;
  title: string;
  desc: string;
  bullets: string[];
  desktopSrc: string;
  mobileSrc: string;
  desktopAlt: string;
  mobileAlt: string;
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'overview',
    label: 'Overview Dashboard',
    eyebrow: 'Unified Command Center',
    title: 'Daily weigh-ins, rolling trends & BMI zones in one view',
    desc: 'See starting weight, current weight, cumulative change, and weekly pace alongside a 14-day smoothed trajectory and shaded BMI bands.',
    bullets: [
      '14-day rolling average smooths daily water fluctuations',
      'Shaded BMI classification bands calibrated to your height',
      'Collapsible icon navigation rail on both desktop and mobile',
    ],
    desktopSrc: './screenshots/desktop-overview.png',
    mobileSrc: './screenshots/mobile-overview.png',
    desktopAlt: 'FitPulse Pro desktop overview dashboard showing trajectory chart and KPIs',
    mobileAlt: 'FitPulse Pro mobile overview showing KPI cards and weight trajectory',
  },
  {
    id: 'analytics',
    label: 'Weight Analytics',
    eyebrow: 'Monthly & Velocity Breakdown',
    title: 'Measure monthly progress and weekly rate of change',
    desc: 'Compare month-over-month weight changes, weekly velocity deltas, and moving averages to spot plateaus early.',
    bullets: [
      'Monthly weight loss bar summaries and weekly velocity charts',
      'Trailing 4-week velocity with healthy-pace target band',
      'Weekly weight loss moving average trend analysis',
    ],
    desktopSrc: './screenshots/desktop-analytics.png',
    mobileSrc: './screenshots/mobile-analytics.png',
    desktopAlt: 'FitPulse Pro monthly weight loss and velocity analytics',
    mobileAlt: 'FitPulse Pro mobile monthly and velocity analytics view',
  },
  {
    id: 'forecast',
    label: 'Forecasting Interface',
    eyebrow: 'Dynamic 6 to 60-Month Projections',
    title: 'Explore potential trajectories with backtested models',
    desc: 'Compare four statistical models—including Physiological Exponential Decay—evaluated on a strict 30-day out-of-sample backtest with 95% confidence bands.',
    bullets: [
      'Adjustable 6M, 12M, 18M, 24M, 36M, or custom 1–60 month horizons',
      'Interactive What-If Simulator for pace and target scenarios',
      'Model projections are statistical estimates, not medical guarantees',
    ],
    desktopSrc: './screenshots/desktop-forecast.png',
    mobileSrc: './screenshots/mobile-forecast.png',
    desktopAlt: 'FitPulse Pro dynamic weight forecasting and backtest interface',
    mobileAlt: 'FitPulse Pro mobile weight forecast view',
  },
  {
    id: 'glp1',
    label: 'GLP-1 Tracking',
    eyebrow: 'Medication & Wellness Log',
    title: 'Structured tracking for Ozempic, Mounjaro & body metrics',
    desc: 'Record weekly injection doses, rotate injection sites, log side-effect notes, and track dose-titration timing windows alongside adaptive TDEE and protein targets.',
    bullets: [
      'Weekly shot log with automatic site rotation tracking',
      'Current dose selector and titration window forecast',
      'Body composition, waist-to-height ratio, and clinician PDF export',
    ],
    desktopSrc: './screenshots/desktop-glp1.png',
    mobileSrc: './screenshots/mobile-glp1.png',
    desktopAlt: 'FitPulse Pro GLP-1 injection log and site rotation tracker',
    mobileAlt: 'FitPulse Pro mobile GLP-1 tracking interface',
  },
  {
    id: 'photos',
    label: 'Progress Photography',
    eyebrow: 'Private On-Device Timeline',
    title: 'Compare visual progress without uploading a single photo',
    desc: 'Store progress photos directly inside your browser or device IndexedDB with an interactive Before/After comparison slider.',
    bullets: [
      '100% local IndexedDB storage—photos never leave your device',
      'Side-by-side and draggable Before/After comparison slider',
      'Date-tagged entries aligned with your weight timeline',
    ],
    desktopSrc: './screenshots/desktop-photos.png',
    mobileSrc: './screenshots/mobile-photos.png',
    desktopAlt: 'FitPulse Pro private on-device progress photography timeline',
    mobileAlt: 'FitPulse Pro mobile progress photos interface',
  },
];

/* Single-Module-in-Focus Scroll Reveal Wrapper (respects prefers-reduced-motion) */
const RevealSection: React.FC<{
  id?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ id, className = '', children }) => {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      setFocused(true);
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
        }
      },
      { threshold: 0.06 }
    );

    const focusObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setFocused(entry.isIntersecting);
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.18, rootMargin: '-12% 0px -18% 0px' }
    );

    revealObserver.observe(el);
    focusObserver.observe(el);
    return () => {
      revealObserver.disconnect();
      focusObserver.disconnect();
    };
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className={`lp-section lp-reveal ${visible ? 'is-visible' : ''} ${focused ? 'is-focused' : ''} ${className}`}
    >
      {children}
    </section>
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  isAuthenticated,
  standalone = false,
  onOpenLogin,
  onOpenSignup,
  onEnterDemoPreview,
  onGoToDashboard,
}) => {
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseKey>('overview');
  const currentShowcase =
    SHOWCASE_ITEMS.find((item) => item.id === activeShowcase) ?? SHOWCASE_ITEMS[0];

  return (
    <div data-theme="dark" className={`lp-root ${standalone ? 'lp-standalone' : ''}`}>
      {/* Restrained Atmospheric Background */}
      <div className="lp-bg-atmosphere" aria-hidden="true">
        <div className="lp-bg-glow-1" />
        <div className="lp-bg-glow-2" />
        <div className="lp-bg-grid" />
      </div>

      {/* Compact Sticky Top Navigation (Standalone Logged-Out Visitors Only) */}
      {standalone && (
        <div className="lp-navbar-wrap">
          <header className="lp-navbar">
            <a
              href="#top"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                textDecoration: 'none',
              }}
            >
              <div className="nested-brand-badge">
                <Activity size={18} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-primary)',
                    fontWeight: 800,
                    fontSize: '1.05rem',
                    color: 'var(--text-main)',
                    lineHeight: 1.1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  FitPulse Pro
                </div>
                <div className="lp-nav-subtitle" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Health Intelligence
                </div>
              </div>
            </a>

            <nav className="lp-nav-links" aria-label="Landing page sections">
              <a href="#features" className="lp-nav-link">
                Features
              </a>
              <a href="#showcase" className="lp-nav-link">
                Showcase
              </a>
              <a href="#how-it-works" className="lp-nav-link">
                How It Works
              </a>
              <a href="#privacy" className="lp-nav-link">
                Privacy &amp; Offline
              </a>
              <a
                href={APK_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="lp-nav-link"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--accent)' }}
              >
                <Download size={14} />
                <span>Downloads</span>
              </a>
            </nav>

            <div className="lp-nav-actions">
              <button type="button" className="btn-secondary" onClick={onOpenLogin}>
                <LogIn size={15} />
                <span>Log In</span>
              </button>
              <button type="button" className="btn-primary" onClick={onOpenSignup}>
                <UserPlus size={15} />
                <span>Sign Up</span>
              </button>
            </div>
          </header>
        </div>
      )}

      <div id="top" className="lp-container">
        {/* 1. ASYMMETRIC 2-COLUMN HERO */}
        <section className="lp-hero">
          <div className="lp-hero-grid">
            {/* Left Editorial Column */}
            <div>
              <div className="lp-eyebrow">
                <Sparkles size={13} />
                <span>OFFLINE-FIRST HEALTH INTELLIGENCE</span>
              </div>

              <h1 className="lp-hero-title">
                Your Health.
                <br />
                Your Data.
                <br />
                <span className="lp-hero-title-accent">Your Trajectory.</span>
              </h1>

              <p className="lp-hero-desc">
                FitPulse Pro brings scientific clarity to personal weight analytics, multi-model
                trajectory forecasting, body composition, and GLP-1 medication tracking—built
                local-first for Web PWA and Android.
              </p>

              <div className="lp-hero-ctas">
                {isAuthenticated ? (
                  <>
                    {onGoToDashboard && (
                      <button
                        type="button"
                        className="btn-primary lp-btn-lg"
                        onClick={onGoToDashboard}
                      >
                        <span>Open My Dashboard</span>
                        <ArrowRight size={17} />
                      </button>
                    )}
                    <a
                      href={APK_RELEASES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary lp-btn-lg"
                      style={{ textDecoration: 'none' }}
                    >
                      <Download size={16} color="var(--accent)" />
                      <span>Downloads</span>
                    </a>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-primary lp-btn-lg"
                      onClick={onOpenSignup}
                    >
                      <span>Create Free Account</span>
                      <ArrowRight size={17} />
                    </button>
                    {onEnterDemoPreview && (
                      <button
                        type="button"
                        className="btn-secondary lp-btn-lg"
                        onClick={onEnterDemoPreview}
                      >
                        <Sparkles size={16} color="var(--accent)" />
                        <span>Explore Interactive Demo</span>
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Subtle 4-Pillar Capability Strip */}
              <div className="lp-hero-pillars">
                <div className="lp-pillar-item">
                  <span className="lp-pillar-icon">
                    <TrendingDown size={18} />
                  </span>
                  <span className="lp-pillar-title">BMI &amp; Trends</span>
                  <span className="lp-pillar-sub">14-day rolling signal</span>
                </div>
                <div className="lp-pillar-item">
                  <span className="lp-pillar-icon" style={{ color: 'var(--accent-forecast)' }}>
                    <Compass size={18} />
                  </span>
                  <span className="lp-pillar-title">4 Forecast Models</span>
                  <span className="lp-pillar-sub">30-day backtested</span>
                </div>
                <div className="lp-pillar-item">
                  <span className="lp-pillar-icon" style={{ color: 'var(--accent-secondary)' }}>
                    <Syringe size={18} />
                  </span>
                  <span className="lp-pillar-title">GLP-1 Logging</span>
                  <span className="lp-pillar-sub">Doses &amp; site rotation</span>
                </div>
                <div className="lp-pillar-item">
                  <span className="lp-pillar-icon">
                    <ShieldCheck size={18} />
                  </span>
                  <span className="lp-pillar-title">Local-First</span>
                  <span className="lp-pillar-sub">Offline PWA &amp; APK</span>
                </div>
              </div>
            </div>

            {/* Right Showcase Stage (Actual FitPulse Screenshot + Layered Glass Overlays) */}
            <div className="lp-hero-stage">
              <div className="lp-stage-backlight" aria-hidden="true" />

              <div className="lp-browser-frame">
                <div className="lp-browser-chrome">
                  <div className="lp-chrome-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="lp-chrome-url">FitPulse Pro • Trend Analysis</div>
                  <div style={{ width: '36px' }} />
                </div>
                <img
                  src="./screenshots/desktop-overview.png"
                  alt="FitPulse Pro dashboard showing weight loss trajectory, 14-day rolling average, and BMI zones"
                  className="lp-browser-img"
                />
              </div>

              {/* Floating Glassmorphic Card 1: Trajectory Signal */}
              <div className="lp-float-card lp-float-top">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginBottom: '6px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--accent-secondary)',
                    }}
                  >
                    Rolling Signal
                  </span>
                  <TrendingDown size={14} color="var(--accent)" />
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-primary)',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: 'var(--text-main)',
                  }}
                >
                  14-Day Smoothed
                </div>
                <svg
                  viewBox="0 0 160 32"
                  width="100%"
                  height="30"
                  style={{ marginTop: '6px', display: 'block' }}
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="lpSparkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#66B58B" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#66B58B" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M2,7 C28,9 44,15 72,18 C100,21 124,24 158,27 L158,32 L2,32 Z"
                    fill="url(#lpSparkGrad)"
                  />
                  <path
                    d="M2,7 C28,9 44,15 72,18 C100,21 124,24 158,27"
                    fill="none"
                    stroke="#66B58B"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  BMI bands &amp; milestone markers
                </div>
              </div>

              {/* Floating Glassmorphic Card 2: Forecast Envelope */}
              <div className="lp-float-card lp-float-bottom">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '4px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--accent-forecast)',
                    }}
                  >
                    Multi-Model Forecast
                  </span>
                  <Compass size={14} color="var(--accent-forecast)" />
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-primary)',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    color: 'var(--text-main)',
                  }}
                >
                  6–60 Month Horizon
                </div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    marginTop: '2px',
                  }}
                >
                  95% confidence band • 30-day backtest
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. BENTO FEATURE CARDS (6 CORE CAPABILITIES) */}
        <RevealSection id="features">
          <div className="lp-section-header centered">
            <div className="lp-eyebrow">
              <Layers size={13} />
              <span>Core Capabilities</span>
            </div>
            <h2 className="lp-section-title">
              Built for longitudinal clarity, not noisy fitness gimmicks.
            </h2>
            <p className="lp-section-sub">
              Every module in FitPulse Pro is engineered around readable physiological signals,
              transparent statistical modeling, and user-controlled data storage.
            </p>
          </div>

          <div className="lp-bento-grid">
            {/* Feature 1 (Featured Wide): Weight Trajectory & BMI Zones */}
            <article className="lp-feature-card lp-span-2 lp-span-2-inner">
              <div>
                <div className="lp-feature-icon">
                  <TrendingDown size={20} color="var(--accent)" />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px' }}>
                  Weight Trajectory &amp; BMI Zones
                </h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Plot daily weigh-ins against a 14-day rolling average, milestone annotations, and
                  height-calibrated BMI classification zones so daily noise never hides real progress.
                </p>
              </div>
              <div className="lp-feature-preview" aria-hidden="true">
                <svg viewBox="0 0 280 120" width="100%" height="118" style={{ display: 'block' }}>
                  {/* Shaded BMI zones */}
                  <rect x="0" y="6" width="280" height="34" fill="rgba(229,181,103,0.10)" rx="4" />
                  <rect x="0" y="44" width="280" height="34" fill="rgba(128,201,197,0.10)" rx="4" />
                  <rect x="0" y="82" width="280" height="32" fill="rgba(102,181,139,0.12)" rx="4" />
                  <text x="8" y="20" fill="#A6B9AD" fontSize="8" fontFamily="sans-serif">
                    Overweight Zone
                  </text>
                  <text x="8" y="96" fill="#66B58B" fontSize="8" fontFamily="sans-serif">
                    Normal BMI Band
                  </text>
                  {/* Rolling average curve */}
                  <path
                    d="M14,26 C64,34 106,56 154,70 C196,82 232,90 266,95"
                    fill="none"
                    stroke="#66B58B"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  {/* Daily sample points */}
                  {[
                    [16, 24],
                    [44, 34],
                    [74, 41],
                    [104, 58],
                    [136, 62],
                    [168, 76],
                    [202, 81],
                    [236, 92],
                    [264, 94],
                  ].map(([cx, cy], idx) => (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r="3"
                      fill="#80C9C5"
                      stroke="#17251F"
                      strokeWidth="1"
                    />
                  ))}
                </svg>
              </div>
            </article>

            {/* Feature 2: Dynamic Multi-Model Forecasts */}
            <article className="lp-feature-card">
              <div>
                <div className="lp-feature-icon">
                  <Compass size={20} color="var(--accent-forecast)" />
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '8px' }}>
                  Dynamic Multi-Model Forecasts
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.58 }}>
                  Project 6 to 60 months ahead with Physiological Exponential Decay, 95% confidence
                  bands, 30-day out-of-sample backtesting, and What-If sliders.
                </p>
              </div>
              <div className="lp-feature-preview" aria-hidden="true">
                <svg viewBox="0 0 240 84" width="100%" height="82" style={{ display: 'block' }}>
                  <path
                    d="M110,42 L228,16 L228,74 Z"
                    fill="rgba(169,154,245,0.16)"
                  />
                  <path
                    d="M12,18 C48,26 78,34 110,42"
                    fill="none"
                    stroke="#66B58B"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M110,42 C150,48 190,52 228,54"
                    fill="none"
                    stroke="#A99AF5"
                    strokeWidth="2.4"
                    strokeDasharray="5 4"
                    strokeLinecap="round"
                  />
                  <line
                    x1="110"
                    y1="8"
                    x2="110"
                    y2="78"
                    stroke="rgba(240,247,242,0.16)"
                    strokeDasharray="3 3"
                  />
                  <text x="116" y="18" fill="#A99AF5" fontSize="8" fontFamily="sans-serif">
                    95% CI Fan
                  </text>
                </svg>
              </div>
            </article>

            {/* Feature 3: GLP-1 Dose & Site Tracker */}
            <article className="lp-feature-card">
              <div>
                <div className="lp-feature-icon">
                  <Syringe size={20} color="var(--accent-secondary)" />
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '8px' }}>
                  GLP-1 Dose &amp; Site Tracker
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.58 }}>
                  Log weekly Ozempic or Mounjaro shots, rotate injection sites, track side effects,
                  and view upcoming dose-upgrade timing windows.
                </p>
              </div>
              <div className="lp-feature-preview" aria-hidden="true">
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  {['Abdomen L', 'Abdomen R', 'Thigh L', 'Thigh R'].map((site, i) => (
                    <span
                      key={site}
                      style={{
                        fontSize: '0.7rem',
                        padding: '4px 8px',
                        borderRadius: '8px',
                        background:
                          i === 1 ? 'var(--accent-soft)' : 'rgba(240, 247, 242, 0.05)',
                        color: i === 1 ? 'var(--accent)' : 'var(--text-muted)',
                        border:
                          i === 1
                            ? '1px solid rgba(102, 181, 139, 0.4)'
                            : '1px solid var(--border-subtle)',
                        fontWeight: 600,
                      }}
                    >
                      {site}
                    </span>
                  ))}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Weekly dose cadence &amp; symptom notes
                </div>
              </div>
            </article>

            {/* Feature 4: Body Composition & Adaptive TDEE */}
            <article className="lp-feature-card">
              <div>
                <div className="lp-feature-icon">
                  <Dumbbell size={20} color="var(--accent-amber)" />
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '8px' }}>
                  Body Composition &amp; Adaptive TDEE
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.58 }}>
                  Monitor lean muscle preservation, body fat percentage, waist-to-height ratio, and
                  auto-recalculated calorie, protein, and hydration targets.
                </p>
              </div>
              <div className="lp-feature-preview" aria-hidden="true">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    { label: 'Lean Mass', pct: '74%', color: '#66B58B' },
                    { label: 'Body Water', pct: '56%', color: '#80C9C5' },
                    { label: 'Protein Target', pct: '86%', color: '#E5B567' },
                  ].map((bar) => (
                    <div key={bar.label}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.7rem',
                          color: 'var(--text-muted)',
                          marginBottom: '3px',
                        }}
                      >
                        <span>{bar.label}</span>
                        <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{bar.pct}</span>
                      </div>
                      <div
                        style={{
                          height: '5px',
                          borderRadius: '99px',
                          background: 'rgba(240,247,242,0.08)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: bar.pct,
                            height: '100%',
                            background: bar.color,
                            borderRadius: '99px',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {/* Feature 5: Private On-Device Photos */}
            <article className="lp-feature-card">
              <div>
                <div className="lp-feature-icon">
                  <Camera size={20} color="var(--accent)" />
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '8px' }}>
                  Private On-Device Photos
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.58 }}>
                  Keep visual progress strictly local in IndexedDB with an interactive Before/After
                  comparison slider—never uploaded to external servers.
                </p>
              </div>
              <div className="lp-feature-preview" aria-hidden="true">
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '6px',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      height: '58px',
                      borderRadius: '8px',
                      background: 'rgba(102, 181, 139, 0.1)',
                      border: '1px dashed rgba(102, 181, 139, 0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                    }}
                  >
                    Before
                  </div>
                  <div
                    style={{
                      height: '58px',
                      borderRadius: '8px',
                      background: 'rgba(128, 201, 197, 0.12)',
                      border: '1px dashed rgba(128, 201, 197, 0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: 'var(--accent)',
                    }}
                  >
                    After
                  </div>
                </div>
              </div>
            </article>

            {/* Feature 6 (Featured Full-Width): Offline-First PWA & Android APKs */}
            <article className="lp-feature-card lp-span-full lp-span-2-inner">
              <div>
                <div className="lp-feature-icon">
                  <Smartphone size={20} color="var(--accent-secondary)" />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px' }}>
                  Offline-First PWA &amp; Unified Android App
                </h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Use FitPulse Pro as a Progressive Web App or download our single unified Android
                  APK—start 100% offline with zero email required (plus optional 4-digit PIN lock),
                  and sign in anytime to sync offline logs to the cloud automatically.
                </p>
              </div>
              <div className="lp-feature-preview">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: '9px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontWeight: 600 }}>
                      <WifiOff size={14} color="var(--accent)" /> Offline Mode (No Email)
                    </span>
                    <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: '0.72rem' }}>
                      Local Profile • PIN Lock
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: '9px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontWeight: 600 }}>
                      <RefreshCw size={14} color="var(--accent-secondary)" /> Optional Cloud Sync
                    </span>
                    <span style={{ color: 'var(--accent-secondary)', fontWeight: 700, fontSize: '0.72rem' }}>
                      Auto-Merges Offline Data
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </RevealSection>

        {/* 3. DEDICATED PRODUCT SHOWCASE (REAL DESKTOP & MOBILE FRAMES) */}
        <RevealSection id="showcase">
          <div className="lp-section-header centered">
            <div className="lp-eyebrow">
              <BarChart3 size={13} />
              <span>Product Interface</span>
            </div>
            <h2 className="lp-section-title">
              Designed for focus on desktop and speed on mobile.
            </h2>
            <p className="lp-section-sub">
              Explore the actual FitPulse Pro workspace—crafted in Soft Sage Light and Midnight
              Slate Dark neumorphism with a unified collapsible icon rail on every screen size.
            </p>
          </div>

          <div className="lp-showcase-tabs" role="tablist" aria-label="Product views">
            {SHOWCASE_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeShowcase === item.id}
                className={`lp-showcase-tab ${activeShowcase === item.id ? 'active' : ''}`}
                onClick={() => setActiveShowcase(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="lp-showcase-panel">
            {/* Desktop + Mobile Device Frames */}
            <div className="lp-devices-composite">
              <div className="lp-desktop-frame">
                <div className="lp-browser-chrome">
                  <div className="lp-chrome-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="lp-chrome-url">FitPulse Pro • {currentShowcase.label}</div>
                  <div style={{ width: '28px' }} />
                </div>
                <img
                  src={currentShowcase.desktopSrc}
                  alt={currentShowcase.desktopAlt}
                  className="lp-browser-img"
                />
              </div>

              <div className="lp-mobile-frame">
                <div className="lp-mobile-notch" aria-hidden="true" />
                <div className="lp-mobile-screen">
                  <img
                    src={currentShowcase.mobileSrc}
                    alt={currentShowcase.mobileAlt}
                  />
                </div>
              </div>
            </div>

            {/* Active Module Context */}
            <div>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--accent)',
                  marginBottom: '8px',
                }}
              >
                {currentShowcase.eyebrow}
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.22, marginBottom: '12px' }}>
                {currentShowcase.title}
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.62, marginBottom: '18px' }}>
                {currentShowcase.desc}
              </p>

              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  marginBottom: '22px',
                }}
              >
                {currentShowcase.bullets.map((b) => (
                  <li
                    key={b}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '9px',
                      fontSize: '0.84rem',
                      color: 'var(--text-main)',
                      lineHeight: 1.45,
                    }}
                  >
                    <CheckCircle2
                      size={16}
                      color="var(--accent)"
                      style={{ flexShrink: 0, marginTop: '2px' }}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {!isAuthenticated && onEnterDemoPreview && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onEnterDemoPreview}
                >
                  <Sparkles size={15} color="var(--accent)" />
                  <span>Explore This in Interactive Demo</span>
                </button>
              )}
            </div>
          </div>
        </RevealSection>

        {/* 4. HOW IT WORKS (01 TRACK -> 02 ANALYZE -> 03 FORECAST) */}
        <RevealSection id="how-it-works">
          <div className="lp-section-header centered">
            <div className="lp-eyebrow">
              <Activity size={13} />
              <span>How It Works</span>
            </div>
            <h2 className="lp-section-title">From daily check-in to long-term clarity</h2>
            <p className="lp-section-sub">
              Three focused stages turn simple daily measurements into actionable trends and
              transparent statistical projections.
            </p>
          </div>

          <div className="lp-steps-grid">
            <div className="lp-step-card">
              <span className="lp-step-num">01 — TRACK</span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Record Your Signals</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Record weight, body measurements, medication doses, side effects, and on-device
                progress photos—or import existing CSV history in seconds.
              </p>
              <div className="lp-feature-preview" aria-hidden="true" style={{ marginTop: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <span>Weight • Body Fat • GLP-1</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 700 }}>+ Quick Log</span>
                </div>
              </div>
            </div>

            <div className="lp-step-card">
              <span className="lp-step-num" style={{ color: 'var(--accent-secondary)' }}>
                02 — ANALYZE
              </span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Understand True Trends</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Separate genuine physiological momentum from daily fluctuation using 14-day rolling
                averages, monthly summaries, BMI bands, and muscle-preservation metrics.
              </p>
              <div className="lp-feature-preview" aria-hidden="true" style={{ marginTop: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <span>Velocity • BMI • TDEE</span>
                  <span style={{ color: 'var(--accent-secondary)', fontWeight: 700 }}>Smoothed</span>
                </div>
              </div>
            </div>

            <div className="lp-step-card">
              <span className="lp-step-num" style={{ color: 'var(--accent-forecast)' }}>
                03 — FORECAST
              </span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Explore Your Trajectory</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Explore potential future trajectories across 6 to 60 months using four backtested
                forecasting models, 95% confidence bands, and interactive What-If scenarios.
              </p>
              <div className="lp-feature-preview" aria-hidden="true" style={{ marginTop: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <span>4 Models • 30d Backtest</span>
                  <span style={{ color: 'var(--accent-forecast)', fontWeight: 700 }}>6–60 Mo</span>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* 5. PRIVACY & OFFLINE-FIRST ARCHITECTURE */}
        <RevealSection id="privacy">
          <div className="lp-privacy-card">
            <div>
              <div className="lp-eyebrow">
                <ShieldCheck size={13} />
                <span>Privacy &amp; Offline-First</span>
              </div>
              <h2 className="lp-section-title">
                Your health records belong on your device first.
              </h2>
              <p className="lp-section-sub">
                FitPulse Pro is architected so you can keep logging even without internet access,
                while keeping sensitive progress photos strictly on your own device.
              </p>

              <div className="lp-privacy-list">
                <div className="lp-privacy-item">
                  <div className="lp-privacy-dot">
                    <HardDrive size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '2px' }}>
                      Local-First Storage &amp; Offline PWA
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Logs are cached locally and the installable service worker keeps the app
                      responsive when offline.
                    </div>
                  </div>
                </div>

                <div className="lp-privacy-item">
                  <div className="lp-privacy-dot">
                    <Lock size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '2px' }}>
                      On-Device IndexedDB Photo Vault
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Progress photos are stored locally in browser/device IndexedDB and are never
                      transmitted to remote servers.
                    </div>
                  </div>
                </div>

                <div className="lp-privacy-item">
                  <div className="lp-privacy-dot">
                    <RefreshCw size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '2px' }}>
                      Optional Cloud Sync Queue
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      When signed in to an account, offline edits queue automatically and sync with
                      your FitPulse backend once connectivity returns.
                    </div>
                  </div>
                </div>

                <div className="lp-privacy-item">
                  <div className="lp-privacy-dot">
                    <Smartphone size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '2px' }}>
                      Unified Android App (Offline + Cloud Sync)
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Use one Android app completely offline with no email and optional 4-digit PIN
                      lock—and sign in whenever you want to merge &amp; sync offline data to your server.
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '22px' }}>
                <a
                  href={APK_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                  style={{ textDecoration: 'none' }}
                >
                  <Download size={15} color="var(--accent)" />
                  <span>Open Downloads</span>
                  <ArrowRight size={14} />
                </a>
              </div>
            </div>

            {/* Clean Privacy / Local-First Architecture Illustration (Theme-Aware & Bounded) */}
            <div
              className="neu-inset-sm"
              style={{
                padding: '20px',
                borderRadius: '18px',
                border: '1px solid var(--border-subtle)',
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 400 308" width="100%" height="auto" style={{ display: 'block' }}>
                <defs>
                  <linearGradient id="lpShieldGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="var(--accent-secondary)" stopOpacity="0.06" />
                  </linearGradient>
                </defs>

                {/* Outer Local Boundary */}
                <rect
                  x="12"
                  y="12"
                  width="376"
                  height="176"
                  rx="16"
                  fill="url(#lpShieldGrad)"
                  stroke="var(--accent)"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <text
                  x="28"
                  y="36"
                  fill="var(--accent)"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="Outfit, sans-serif"
                  letterSpacing="0.07em"
                >
                  YOUR DEVICE (LOCAL-FIRST BOUNDARY)
                </text>

                {/* Two local storage blocks */}
                <rect
                  x="28"
                  y="52"
                  width="164"
                  height="118"
                  rx="12"
                  fill="var(--bg-card)"
                  stroke="var(--border-subtle)"
                />
                <text x="42" y="78" fill="var(--text-main)" fontSize="12" fontWeight="700" fontFamily="Outfit, sans-serif">
                  IndexedDB Vault
                </text>
                <text x="42" y="98" fill="var(--text-muted)" fontSize="10" fontFamily="sans-serif">
                  • Progress Photos
                </text>
                <text x="42" y="115" fill="var(--text-muted)" fontSize="10" fontFamily="sans-serif">
                  • Never Uploaded
                </text>
                <text x="42" y="136" fill="var(--accent)" fontSize="10" fontWeight="700" fontFamily="sans-serif">
                  100% On-Device
                </text>

                <rect
                  x="208"
                  y="52"
                  width="164"
                  height="118"
                  rx="12"
                  fill="var(--bg-card)"
                  stroke="var(--border-subtle)"
                />
                <text x="222" y="78" fill="var(--text-main)" fontSize="12" fontWeight="700" fontFamily="Outfit, sans-serif">
                  Offline Cache &amp; Queue
                </text>
                <text x="222" y="98" fill="var(--text-muted)" fontSize="10" fontFamily="sans-serif">
                  • Weigh-ins &amp; GLP-1
                </text>
                <text x="222" y="115" fill="var(--text-muted)" fontSize="10" fontFamily="sans-serif">
                  • Service Worker PWA
                </text>
                <text x="222" y="136" fill="var(--accent-secondary)" fontSize="10" fontWeight="700" fontFamily="sans-serif">
                  Works Without Internet
                </text>

                {/* Sync connector arrow */}
                <line
                  x1="290"
                  y1="172"
                  x2="290"
                  y2="216"
                  stroke="var(--accent-forecast)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <polygon points="285,212 295,212 290,220" fill="var(--accent-forecast)" />

                {/* Optional Sync Box */}
                <rect
                  x="12"
                  y="222"
                  width="376"
                  height="72"
                  rx="14"
                  fill="var(--bg-card)"
                  stroke="var(--accent-forecast)"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <text x="28" y="246" fill="var(--text-main)" fontSize="12" fontWeight="700" fontFamily="Outfit, sans-serif">
                  Optional Cloud Sync (Web &amp; Online App)
                </text>
                <text x="28" y="265" fill="var(--text-muted)" fontSize="10" fontFamily="sans-serif">
                  Syncs queued metric logs across devices when online.
                </text>
                <text x="28" y="280" fill="var(--text-subtle)" fontSize="9.5" fontFamily="sans-serif">
                  Completely skipped in the 100% Offline Android build.
                </text>
              </svg>
            </div>
          </div>
        </RevealSection>

        {/* 6. FINAL CTA SECTION */}
        <RevealSection>
          <div className="lp-cta-banner">
            <div className="lp-cta-glow" aria-hidden="true" />
            <div style={{ position: 'relative', zIndex: 1, maxWidth: '640px', margin: '0 auto' }}>
              <h2 className="lp-section-title" style={{ marginBottom: '12px' }}>
                Take control of your health journey.
              </h2>
              <p className="lp-section-sub" style={{ marginBottom: '26px' }}>
                Track your progress, understand your trends and explore your future trajectory with
                FitPulse Pro.
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '12px' }}>
                {isAuthenticated ? (
                  <>
                    {onGoToDashboard && (
                      <button
                        type="button"
                        className="btn-primary lp-btn-lg"
                        onClick={onGoToDashboard}
                      >
                        <span>Open My Dashboard</span>
                        <ArrowRight size={17} />
                      </button>
                    )}
                    <a
                      href={APK_RELEASES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary lp-btn-lg"
                      style={{ textDecoration: 'none' }}
                    >
                      <Download size={16} color="var(--accent)" />
                      <span>Downloads</span>
                    </a>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-primary lp-btn-lg"
                      onClick={onOpenSignup}
                    >
                      <UserPlus size={16} />
                      <span>Create Free Account</span>
                    </button>
                    {onEnterDemoPreview && (
                      <button
                        type="button"
                        className="btn-secondary lp-btn-lg"
                        onClick={onEnterDemoPreview}
                      >
                        <Sparkles size={16} color="var(--accent)" />
                        <span>Try Interactive Demo</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </RevealSection>

        {standalone && (
          <footer
            style={{
              textAlign: 'center',
              padding: '12px 0 44px',
              color: 'var(--text-subtle)',
              fontSize: '0.8rem',
              borderTop: '1px solid var(--border-subtle)',
              marginTop: '12px',
            }}
          >
            FitPulse Pro • Offline-First Health Analytics for Web PWA &amp; Android
          </footer>
        )}
      </div>
    </div>
  );
};
