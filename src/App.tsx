import React, { useState, useEffect, useCallback } from 'react';
import { WeightRecord, GoalTarget, UnitSystem } from './types/health';
import { loadRecords, saveRecords, loadGoalTarget, saveGoalTarget, loadUnit, saveUnit } from './utils/storage';
import { api } from './utils/api';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { GoalProgressCard } from './components/GoalProgressCard';
import { MetricStatCards } from './components/MetricStatCards';
import { WeightGoalChart } from './components/WeightGoalChart';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { DataTable } from './components/DataTable';
import { AddRecordModal } from './components/AddRecordModal';
import { GoalModal } from './components/GoalModal';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { LineChart, Table, Lock, Sparkles } from 'lucide-react';

const DashboardContent: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth();

  const [records, setRecords] = useState<WeightRecord[]>([]);
  const [goal, setGoal] = useState<GoalTarget>({ startWeight: 186, targetWeight: 90, startDate: '2026-03-01', unit: 'kg' });
  const [unit, setUnit] = useState<UnitSystem>('kg');
  const [activeTab, setActiveTab] = useState<'analytics' | 'history'>('analytics');
  const [dataLoading, setDataLoading] = useState<boolean>(false);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Load user data from Centralized API Backend (or Local Storage fallback)
  const fetchUserData = useCallback(async () => {
    setDataLoading(true);
    try {
      if (user) {
        // Authenticated mode -> fetch from centralized database API
        const [fetchedRecords, fetchedGoal] = await Promise.all([
          api.getRecords(),
          api.getGoal(),
        ]);
        setRecords(fetchedRecords);
        setGoal(fetchedGoal);
        if (user.unitPreference) {
          setUnit(user.unitPreference);
        }
      } else {
        // Unauthenticated mode -> fallback to local storage demo data
        const localRecs = loadRecords();
        const localGoal = loadGoalTarget(localRecs);
        const localUnit = loadUnit();
        setRecords(localRecs);
        setGoal(localGoal);
        setUnit(localUnit);
      }
    } catch (err) {
      console.warn('Failed to load data from API server, using local storage fallback', err);
      const localRecs = loadRecords();
      const localGoal = loadGoalTarget(localRecs);
      const localUnit = loadUnit();
      setRecords(localRecs);
      setGoal(localGoal);
      setUnit(localUnit);
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchUserData();
    }
  }, [user, authLoading, fetchUserData]);

  const handleToggleUnit = async (newUnit: UnitSystem) => {
    setUnit(newUnit);
    saveUnit(newUnit);
    if (user) {
      try {
        await api.updateSettings({ unitPreference: newUnit });
      } catch (err) {
        console.error('Failed to sync unit preference to API', err);
      }
    }
  };

  const handleAddRecord = async (newRec: WeightRecord) => {
    const updated = [...records, newRec].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    setRecords(updated);
    saveRecords(updated);

    if (user) {
      try {
        await api.addRecord(newRec);
      } catch (err) {
        console.error('Failed to add record to API database', err);
      }
    }
  };

  const handleDeleteRecord = async (id: string) => {
    const updated = records.filter(r => r.id !== id);
    setRecords(updated);
    saveRecords(updated);

    if (user) {
      try {
        await api.deleteRecord(id);
      } catch (err) {
        console.error('Failed to delete record from API database', err);
      }
    }
  };

  const handleImportRecords = async (newRecords: WeightRecord[]) => {
    setRecords(newRecords);
    saveRecords(newRecords);

    if (user) {
      try {
        await api.importRecords(newRecords);
        const refreshed = await api.getRecords();
        setRecords(refreshed);
      } catch (err) {
        console.error('Failed to import records to API database', err);
      }
    }
  };

  const handleSaveGoal = async (newGoal: GoalTarget) => {
    setGoal(newGoal);
    saveGoalTarget(newGoal);

    if (user) {
      try {
        await api.updateGoal(newGoal);
      } catch (err) {
        console.error('Failed to save goal to API database', err);
      }
    }
  };

  const openAuthModalWithMode = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const latestRecord = records.length > 0 ? records[records.length - 1] : undefined;
  const previousRecord = records.length > 1 ? records[records.length - 2] : undefined;

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '16px' }} className="app-layout">

      {/* Top Header */}
      <Header
        unit={unit}
        onToggleUnit={handleToggleUnit}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenGoalModal={() => setIsGoalModalOpen(true)}
        onOpenAuthModal={openAuthModalWithMode}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        records={records}
        onImportRecords={handleImportRecords}
      />

      {/* Guest Centralized Mode Banner */}
      {!user && !authLoading && (
        <div className="glass-card" style={{
          padding: '12px 20px',
          marginBottom: '20px',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          border: '1px solid rgba(6, 182, 212, 0.25)',
          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={20} color="#06b6d4" />
            <span style={{ fontSize: '0.88rem', color: '#e5e7eb' }}>
              <strong>Centralized Cloud Sync Available!</strong> Create a free account or log in to sync your weight logs across devices.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => openAuthModalWithMode('login')}>
              Log In
            </button>
            <button className="btn-primary" style={{ fontSize: '0.8rem', padding: '6px 14px' }} onClick={() => openAuthModalWithMode('signup')}>
              Sign Up Free
            </button>
          </div>
        </div>
      )}

      {/* Navigation Tabs Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }} className="nav-tabs">
        <button
          onClick={() => setActiveTab('analytics')}
          style={{
            padding: '10px 22px',
            borderRadius: '14px',
            fontSize: '0.95rem',
            fontWeight: 600,
            cursor: 'pointer',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: activeTab === 'analytics'
              ? 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)'
              : 'rgba(255, 255, 255, 0.06)',
            color: activeTab === 'analytics' ? '#ffffff' : 'var(--text-muted)',
            boxShadow: activeTab === 'analytics' ? '0 4px 16px rgba(16, 185, 129, 0.3)' : 'none',
            transition: 'all 0.25s ease'
          }}
        >
          <LineChart size={18} /> Analytics & Graphs
        </button>

        <button
          onClick={() => setActiveTab('history')}
          style={{
            padding: '10px 22px',
            borderRadius: '14px',
            fontSize: '0.95rem',
            fontWeight: 600,
            cursor: 'pointer',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: activeTab === 'history'
              ? 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)'
              : 'rgba(255, 255, 255, 0.06)',
            color: activeTab === 'history' ? '#ffffff' : 'var(--text-muted)',
            boxShadow: activeTab === 'history' ? '0 4px 16px rgba(16, 185, 129, 0.3)' : 'none',
            transition: 'all 0.25s ease'
          }}
        >
          <Table size={18} /> Entry History ({records.length})
        </button>
      </div>

      {/* Target Progress Card */}
      <div style={{ marginBottom: '24px' }}>
        <GoalProgressCard
          goal={goal}
          currentRecord={latestRecord}
          unit={unit}
          onEditGoal={() => setIsGoalModalOpen(true)}
        />
      </div>

      {/* KPI Metric Stat Cards */}
      <MetricStatCards
        latestRecord={latestRecord}
        previousRecord={previousRecord}
        unit={unit}
      />

      {/* Tab 1: Analytics & Graphs */}
      {activeTab === 'analytics' && (
        <>
          {/* Main Selectable Graph (Weight, BMI, or Both) */}
          <WeightGoalChart
            records={records}
            goal={goal}
            unit={unit}
          />

          {/* Detailed Health Analytics (BMI History & Body Composition) */}
          <AnalyticsCharts
            records={records}
            unit={unit}
          />
        </>
      )}

      {/* Tab 2: Entry History */}
      {activeTab === 'history' && (
        <DataTable
          records={records}
          unit={unit}
          onDeleteRecord={handleDeleteRecord}
        />
      )}

      {/* Modals */}
      <AddRecordModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddRecord={handleAddRecord}
        unit={unit}
        defaultHeightCm={user?.defaultHeightCm || latestRecord?.height || 178}
      />

      <GoalModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        currentGoal={goal}
        onSaveGoal={handleSaveGoal}
        activeUnit={unit}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authMode}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        currentUnit={unit}
        onUnitChange={handleToggleUnit}
      />

      {/* Footer */}
      <footer style={{ textAlign: 'center', margin: '32px 0 16px 0', color: 'var(--text-subtle)', fontSize: '0.8rem' }}>
        FitPulse Pro Health & Weight Analytics Dashboard • {user ? `Logged in as ${user.email} (Centralized SQLite DB)` : 'Guest Mode (Data saved locally)'}
      </footer>

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <DashboardContent />
    </AuthProvider>
  );
};

export default App;
