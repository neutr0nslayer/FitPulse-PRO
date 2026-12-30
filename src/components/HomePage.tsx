import React from 'react';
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
  Sun,
  Moon,
  ArrowRight,
  ShieldCheck,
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

const FEATURES = [
  {
    icon: <TrendingDown size={20} color="var(--accent)" />,
    title: 'Weight Trajectory & BMI Zones',
    desc: 'Track daily weigh-ins with 14-day rolling averages, milestone markers, and shaded BMI classification bands.',
  },
  {
    icon: <Compass size={20} color="var(--accent-cyan)" />,
    title: 'Dynamic Multi-Model Forecasts',
    desc: 'Project 6 to 60 months ahead with Physiological Exponential Decay, 95% confidence bands, 30-day backtesting, and What-If sliders.',
  },
  {
    icon: <Syringe size={20} color="var(--accent-violet)" />,
    title: 'GLP-1 Dose & Site Tracker',
    desc: 'Log weekly Ozempic or Mounjaro shots, rotate injection sites, journal side effects, and forecast dose upgrade windows.',
  },
  {
    icon: <Dumbbell size={20} color="var(--accent-amber)" />,
    title: 'Body Composition & Adaptive TDEE',
    desc: 'Monitor muscle mass preservation, waist-to-height ratio, and auto-updating calorie, protein, and hydration targets.',
  },
  {
    icon: <Camera size={20} color="var(--accent)" />,
    title: 'Private On-Device Photos',
    desc: 'Store progress photos locally in IndexedDB with a Before/After comparison slider—never uploaded to any server.',
  },
  {
    icon: <ShieldCheck size={20} color="var(--accent-cyan)" />,
    title: 'Offline-First PWA & Android APKs',
    desc: 'Works seamlessly offline with automatic cloud sync, plus a standalone 100% offline Android APK with optional 4-digit PIN lock.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  isAuthenticated,
  standalone = false,
  theme,
  onToggleTheme,
  onOpenLogin,
  onOpenSignup,
  onEnterDemoPreview,
  onGoToDashboard,
}) => {
  return (
    <div
      style={
        standalone
          ? { maxWidth: '1040px', margin: '0 auto', padding: '24px 20px 56px', minHeight: '100vh' }
          : { width: '100%' }
      }
      className="section-stack"
    >
      {/* Minimal Top Bar for Standalone Logged-Out Visitors */}
      {standalone && (
        <header
          className="neu-card"
          style={{
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="nested-brand-badge">
              <Activity size={18} />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-primary)', fontWeight: 800, fontSize: '1.08rem', color: 'var(--text-main)', lineHeight: 1.1 }}>
                FitPulse Pro
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Health, Weight &amp; GLP-1 Analytics
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={onToggleTheme}
              style={{ padding: '8px 10px' }}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <a
              href="https://github.com/neutr0nslayer/FitPulse-PRO/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              style={{ textDecoration: 'none' }}
            >
              <Smartphone size={15} color="var(--accent)" /> <span className="btn-label">Download APKs</span>
            </a>
            <button type="button" className="btn-secondary" onClick={onOpenLogin}>
              <LogIn size={15} /> Log In
            </button>
            <button type="button" className="btn-primary" onClick={onOpenSignup}>
              <UserPlus size={15} /> Sign Up
            </button>
          </div>
        </header>
      )}

      {/* Hero Section (Data-Free Product Overview) */}
      <section className="neu-card" style={{ padding: '36px 28px', textAlign: 'center' }}>
        <div
          className="neu-inset-sm"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            fontSize: '0.74rem',
            fontWeight: 700,
            color: 'var(--accent)',
            marginBottom: '16px',
          }}
        >
          <Sparkles size={13} /> Offline-Capable Health &amp; GLP-1 Intelligence
        </div>

        <h1
          style={{
            fontSize: 'clamp(1.7rem, 3.2vw, 2.35rem)',
            fontWeight: 800,
            color: 'var(--text-main)',
            lineHeight: 1.18,
            maxWidth: '680px',
            margin: '0 auto 14px',
          }}
        >
          Precision Weight Analytics, Multi-Model Forecasts &amp; GLP-1 Tracking
        </h1>

        <p
          style={{
            fontSize: '0.96rem',
            color: 'var(--text-muted)',
            maxWidth: '620px',
            margin: '0 auto 26px',
            lineHeight: 1.6,
          }}
        >
          FitPulse Pro turns your weigh-ins, body composition, and weekly medication logs into clear physiological trends, dynamic multi-month forecasts, and printable clinician reports—online or 100% offline.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '12px' }}>
          {isAuthenticated ? (
            <>
              {onGoToDashboard && (
                <button type="button" className="btn-primary" onClick={onGoToDashboard}>
                  <span>Open My Dashboard</span> <ArrowRight size={16} />
                </button>
              )}
              <a
                href="https://github.com/neutr0nslayer/FitPulse-PRO/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <Smartphone size={15} color="var(--accent)" /> Download Android APKs
              </a>
            </>
          ) : (
            <>
              <button type="button" className="btn-primary" onClick={onOpenSignup}>
                <UserPlus size={16} /> Create Free Account
              </button>
              <button type="button" className="btn-secondary" onClick={onOpenLogin}>
                <LogIn size={16} /> Log In
              </button>
              {onEnterDemoPreview && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onEnterDemoPreview}
                  style={{ color: 'var(--accent)' }}
                >
                  <Sparkles size={15} /> Try Interactive Demo
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* 6-Card Feature Grid */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
        {FEATURES.map((f) => (
          <div key={f.title} className="neu-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              className="neu-inset-sm"
              style={{
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {f.icon}
            </div>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
              {f.title}
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              {f.desc}
            </p>
          </div>
        ))}
      </section>

      {standalone && (
        <footer style={{ textAlign: 'center', marginTop: '12px', color: 'var(--text-subtle)', fontSize: '0.78rem' }}>
          FitPulse Pro • Privacy-first health analytics for Web PWA &amp; Android
        </footer>
      )}
    </div>
  );
};
