import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  WeightRecord,
  GoalTarget,
  UnitSystem,
  UserExtras,
  ThemeMode,
  MedicationProfile,
  ReminderSettings,
} from './types/health';
import {
  loadRecords,
  saveRecords,
  loadGoalTarget,
  saveGoalTarget,
  loadUnit,
  saveUnit,
  purgeLegacyGuestStorage,
} from './utils/storage';
import {
  getDefaultExtras,
  loadExtras,
  loadPrivacyMode,
  loadTheme,
  saveExtras,
  savePrivacyMode,
  saveTheme,
} from './utils/featureStorage';
import { generateGuestRandomBundle } from './utils/guestData';
import { openClinicianReport } from './utils/clinicianReport';
import { api } from './utils/api';
import {
  enqueueSyncOp,
  flushSyncQueue,
  getPendingSyncCount,
  isLikelyNetworkError,
  setLastSyncTime,
} from './utils/offlineSync';
import {
  createLocalProfile,
  deleteLocalProfile,
  getActiveProfileId,
  isMobileAppBuild,
  isOfflineMobileMode,
  loadLocalProfiles,
  loadProfileExtras,
  loadProfileGoal,
  loadProfileRecords,
  LocalProfile,
  saveProfileExtras,
  saveProfileGoal,
  saveProfileRecords,
  setActiveProfileId,
  updateLocalProfile,
} from './utils/localProfiles';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  getDefaultSubTab,
  MainSectionId,
  NAV_STRUCTURE,
  NestedSidebar,
} from './components/NavigationRail';
import { SmartAlertsBar } from './components/SmartAlertsBar';
import { GoalProgressCard } from './components/GoalProgressCard';
import { MetricStatCards } from './components/MetricStatCards';
import { WeightGoalChart } from './components/WeightGoalChart';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { ForecastAnalyticsReport } from './components/ForecastAnalyticsReport';
import { Glp1WellnessTab } from './components/Glp1WellnessTab';
import { Glp1LevelsTab } from './components/Glp1LevelsTab';
import { ProgressPhotosTab } from './components/ProgressPhotosTab';
import { DataTable } from './components/DataTable';
import { AddRecordModal } from './components/AddRecordModal';
import { GoalModal } from './components/GoalModal';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { CsvImportModal } from './components/CsvImportModal';
import { RemindersModal } from './components/RemindersModal';
import { LocalProfileModal } from './components/LocalProfileModal';
import { PinLockScreen } from './components/PinLockScreen';
import { HomePage } from './components/HomePage';
import { WifiOff, Plus } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DashboardContent: React.FC = () => {
  const offlineMobile = isOfflineMobileMode();
  const isMobileApp = isMobileAppBuild();
  const { user, isLoading: authLoading } = useAuth();

  // Offline Mobile Local Profiles & 4-Digit PIN State
  const [localProfiles, setLocalProfiles] = useState<LocalProfile[]>(() =>
    offlineMobile ? loadLocalProfiles() : []
  );
  const [activeLocalProfile, setActiveLocalProfile] = useState<LocalProfile | null>(() => {
    if (!offlineMobile) return null;
    const all = loadLocalProfiles();
    const savedId = getActiveProfileId();
    return all.find((p) => p.id === savedId) || all[0] || null;
  });
  const [isPinUnlocked, setIsPinUnlocked] = useState<boolean>(() => {
    if (!offlineMobile) return true;
    const all = loadLocalProfiles();
    const savedId = getActiveProfileId();
    const prof = all.find((p) => p.id === savedId) || all[0] || null;
    return !prof?.pin;
  });
  const [isLocalProfileModalOpen, setIsLocalProfileModalOpen] = useState<boolean>(false);

  // Collapsible Icon Rail navigation state (collapsed by default on mobile, expanded on desktop)
  const [activeSection, setActiveSection] = useState<MainSectionId>(() => {
    if (typeof window !== 'undefined') {
      const s = new URLSearchParams(window.location.search).get('section') as MainSectionId | null;
      if (s && NAV_STRUCTURE.some((n) => n.id === s)) return s;
    }
    return 'overview';
  });
  const [activeSubTab, setActiveSubTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const s = params.get('section') as MainSectionId | null;
      const sub = params.get('sub');
      if (sub) return sub;
      if (s && NAV_STRUCTURE.some((n) => n.id === s)) return getDefaultSubTab(s);
    }
    return getDefaultSubTab('overview');
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth <= 900
  );
  const [isDemoPreview, setIsDemoPreview] = useState<boolean>(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === '1'
  );

  const [records, setRecords] = useState<WeightRecord[]>([]);
  const [goal, setGoal] = useState<GoalTarget>({ startWeight: 104.5, targetWeight: 76, startDate: '2026-07-01', unit: 'kg' });
  const [extras, setExtras] = useState<UserExtras>(() => loadExtras() || getDefaultExtras());
  const [unit, setUnit] = useState<UnitSystem>('kg');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [privacyMode, setPrivacyMode] = useState<boolean>(() => loadPrivacyMode());

  // PWA & Offline Sync state
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const syncingRef = useRef(false);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState(false);

  const handleSelectSection = (section: MainSectionId) => {
    setActiveSection(section);
    setActiveSubTab(getDefaultSubTab(section));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubTab = (subTab: string) => {
    setActiveSubTab(subTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSectionAndSubTab = (section: MainSectionId, subTab: string) => {
    setActiveSection(section);
    setActiveSubTab(subTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    savePrivacyMode(privacyMode);
  }, [privacyMode]);

  // Load user data (Offline Mobile Profile, Logged-In Cloud User, or Fixed 70-Entry 6-Month Guest Preview)
  const fetchUserData = useCallback(async () => {
    // Purge legacy v3 keys so old personal guest data never reappears
    purgeLegacyGuestStorage();

    if (offlineMobile && !user) {
      if (!activeLocalProfile) return;
      const profRecs = loadProfileRecords(activeLocalProfile.id);
      const profGoal = loadProfileGoal(activeLocalProfile.id, profRecs);
      const profExtras = loadProfileExtras(activeLocalProfile.id);
      setRecords(profRecs);
      setGoal(profGoal);
      setExtras(profExtras);
      setUnit(activeLocalProfile.unitPreference || 'kg');
      return;
    }

    try {
      if (user) {
        setPendingSyncCount(getPendingSyncCount(user.id));

        if (!navigator.onLine) {
          const localRecs = activeLocalProfile ? loadProfileRecords(activeLocalProfile.id) : loadRecords();
          const localGoal = activeLocalProfile ? loadProfileGoal(activeLocalProfile.id, localRecs) : loadGoalTarget(localRecs);
          const localExt = activeLocalProfile ? loadProfileExtras(activeLocalProfile.id) : (loadExtras() || getDefaultExtras());
          setRecords(localRecs);
          setGoal(localGoal);
          setExtras(localExt);
          setUnit(user.unitPreference || activeLocalProfile?.unitPreference || loadUnit());
          return;
        }

        if (getPendingSyncCount(user.id) > 0 && !syncingRef.current) {
          syncingRef.current = true;
          setIsSyncing(true);
          try {
            const res = await flushSyncQueue(user.id);
            setPendingSyncCount(res.remaining);
          } finally {
            syncingRef.current = false;
            setIsSyncing(false);
          }
        }

        let [fetchedRecords, fetchedGoal, fetchedExtras] = await Promise.all([
          api.getRecords(),
          api.getGoal(),
          api.getExtras().catch(() => null),
        ]);

        // Merge any records & wellness logs entered offline in a local profile before signing in
        if (activeLocalProfile) {
          const profRecs = loadProfileRecords(activeLocalProfile.id);
          const serverKeys = new Set(
            fetchedRecords.flatMap((r) => [r.id, `${r.startTime.slice(0, 10)}_${r.weight}`])
          );
          const unsyncedRecs = profRecs.filter(
            (r) => !serverKeys.has(r.id) && !serverKeys.has(`${r.startTime.slice(0, 10)}_${r.weight}`)
          );
          if (unsyncedRecs.length > 0) {
            try {
              await api.importRecords(unsyncedRecs);
              fetchedRecords = await api.getRecords();
            } catch {
              setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'IMPORT_RECORDS', payload: unsyncedRecs }));
            }
          }

          const profExtras = loadProfileExtras(activeLocalProfile.id);
          const baseServerExtras = fetchedExtras ? { ...getDefaultExtras(), ...fetchedExtras } : getDefaultExtras();
          const mergeById = <T extends { id: string }>(serverArr: T[], localArr: T[]): T[] => {
            const map = new Map<string, T>();
            serverArr.forEach((item) => map.set(item.id, item));
            localArr.forEach((item) => {
              if (!map.has(item.id)) map.set(item.id, item);
            });
            return Array.from(map.values());
          };
          const mergedShots = mergeById(baseServerExtras.shotLogs, profExtras.shotLogs);
          const mergedSymptoms = mergeById(baseServerExtras.symptoms, profExtras.symptoms);
          const mergedMeas = mergeById(baseServerExtras.measurements, profExtras.measurements);
          const extrasChanged =
            mergedShots.length > baseServerExtras.shotLogs.length ||
            mergedSymptoms.length > baseServerExtras.symptoms.length ||
            mergedMeas.length > baseServerExtras.measurements.length ||
            (baseServerExtras.medicationProfile.medication === 'none' && profExtras.medicationProfile.medication !== 'none');

          if (extrasChanged) {
            const unifiedExtras: UserExtras = {
              ...baseServerExtras,
              medicationProfile:
                baseServerExtras.medicationProfile.medication !== 'none'
                  ? baseServerExtras.medicationProfile
                  : profExtras.medicationProfile,
              shotLogs: mergedShots,
              symptoms: mergedSymptoms,
              measurements: mergedMeas,
            };
            fetchedExtras = unifiedExtras;
            try {
              await api.updateExtras(unifiedExtras);
            } catch {
              setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_EXTRAS', payload: unifiedExtras }));
            }
          }
        }

        setRecords(fetchedRecords);
        setGoal(fetchedGoal);
        const mergedExtras = fetchedExtras ? { ...getDefaultExtras(), ...fetchedExtras } : getDefaultExtras();
        setExtras(mergedExtras);

        saveRecords(fetchedRecords);
        saveGoalTarget(fetchedGoal);
        saveExtras(mergedExtras);
        if (activeLocalProfile) {
          saveProfileRecords(activeLocalProfile.id, fetchedRecords);
          saveProfileGoal(activeLocalProfile.id, fetchedGoal);
          saveProfileExtras(activeLocalProfile.id, mergedExtras);
        }
        setLastSyncTime(new Date().toISOString());

        if (user.unitPreference) {
          setUnit(user.unitPreference);
          saveUnit(user.unitPreference);
        }
      } else {
        setPendingSyncCount(0);
        setUnit(loadUnit());
        const localRecs = loadRecords();
        if (localRecs.length === 0) {
          const bundle = generateGuestRandomBundle();
          setRecords(bundle.records);
          setGoal(bundle.goal);
          setExtras(bundle.extras);
          saveRecords(bundle.records);
          saveGoalTarget(bundle.goal);
          saveExtras(bundle.extras);
        } else {
          setRecords(localRecs);
          setGoal(loadGoalTarget(localRecs));
          setExtras(loadExtras() || getDefaultExtras());
        }
      }
    } catch (err) {
      console.warn('Failed to load data from API server, using local fallback', err);
      const localRecs = loadRecords();
      if (!user && localRecs.length === 0) {
        const bundle = generateGuestRandomBundle();
        setRecords(bundle.records);
        setGoal(bundle.goal);
        setExtras(bundle.extras);
      } else {
        setRecords(localRecs);
        setGoal(loadGoalTarget(localRecs));
        setExtras(loadExtras() || getDefaultExtras());
        setUnit(loadUnit());
      }
    }
  }, [offlineMobile, activeLocalProfile, user]);

  const syncPendingChanges = useCallback(async () => {
    if (!user || !navigator.onLine || syncingRef.current) return;
    syncingRef.current = true;
    setIsSyncing(true);
    try {
      const res = await flushSyncQueue(user.id);
      setPendingSyncCount(res.remaining);
      if (res.synced > 0) {
        const [fetchedRecords, fetchedGoal, fetchedExtras] = await Promise.all([
          api.getRecords(),
          api.getGoal(),
          api.getExtras().catch(() => null),
        ]);
        setRecords(fetchedRecords);
        setGoal(fetchedGoal);
        saveRecords(fetchedRecords);
        saveGoalTarget(fetchedGoal);
        if (fetchedExtras) {
          const merged = { ...getDefaultExtras(), ...fetchedExtras };
          setExtras(merged);
          saveExtras(merged);
        }
      }
    } catch (err) {
      console.warn('Background sync failed; will retry when online', err);
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  }, [user]);

  useEffect(() => {
    if (offlineMobile || !authLoading) {
      fetchUserData();
    }
  }, [offlineMobile, activeLocalProfile, user, authLoading, fetchUserData]);

  // Local Profile Handlers (Offline Mobile Mode)
  const handleSelectLocalProfile = (prof: LocalProfile) => {
    setActiveProfileId(prof.id);
    setActiveLocalProfile(prof);
    setIsPinUnlocked(!prof.pin);
    setIsLocalProfileModalOpen(false);
  };

  const handleCreateLocalProfile = (input: {
    name: string;
    heightCm: number;
    unitPreference: UnitSystem;
    startWeight: number;
    targetWeight: number;
    pin?: string;
  }) => {
    const created = createLocalProfile(input);
    const updatedList = loadLocalProfiles();
    setLocalProfiles(updatedList);
    setActiveProfileId(created.id);
    setActiveLocalProfile(created);
    setIsPinUnlocked(true);
    setIsLocalProfileModalOpen(false);
  };

  const handleUpdateLocalProfile = (updated: LocalProfile) => {
    const nextList = updateLocalProfile(updated);
    setLocalProfiles(nextList);
    setActiveLocalProfile(updated);
  };

  const handleDeleteLocalProfile = (id: string) => {
    const nextList = deleteLocalProfile(id);
    setLocalProfiles(nextList);
    if (activeLocalProfile?.id === id) {
      const fallback = nextList[0] || null;
      setActiveProfileId(fallback?.id || null);
      setActiveLocalProfile(fallback);
      setIsPinUnlocked(!fallback?.pin);
    }
  };

  // Online/offline, PWA install prompt & SW sync events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncPendingChanges();
    };
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => setInstallPrompt(null);
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'TRIGGER_SYNC') {
        syncPendingChanges();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
    };
  }, [syncPendingChanges]);

  // Local PWA Reminder Checker
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const { enabled, shotDayOfWeek, shotTime, weighInEnabled, weighInTime } = extras.reminders;
    if (!enabled && !weighInEnabled) return;

    const timer = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = now.toISOString().slice(0, 10);

      if (enabled && now.getDay() === shotDayOfWeek && hhmm === shotTime) {
        const k = `fitpulse_notified_shot_${todayKey}`;
        if (!localStorage.getItem(k)) {
          localStorage.setItem(k, '1');
          new Notification('FitPulse Pro — Shot Day Reminder', {
            body: 'Time for your scheduled weekly GLP-1 shot!',
            icon: '/icons/icon-192.png',
          });
        }
      }
      if (weighInEnabled && hhmm === weighInTime) {
        const k = `fitpulse_notified_weigh_${todayKey}`;
        if (!localStorage.getItem(k)) {
          localStorage.setItem(k, '1');
          new Notification('FitPulse Pro — Weigh-In Reminder', {
            body: 'Log your morning weigh-in to keep your forecast accurate.',
            icon: '/icons/icon-192.png',
          });
        }
      }
    }, 30000);

    return () => window.clearInterval(timer);
  }, [extras.reminders]);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstallPrompt(null);
  };

  const handleUpdateExtras = async (next: UserExtras) => {
    setExtras(next);
    if (activeLocalProfile) {
      saveProfileExtras(activeLocalProfile.id, next);
    }
    saveExtras(next);

    if (user) {
      if (!navigator.onLine) {
        setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_EXTRAS', payload: next }));
        return;
      }
      try {
        await api.updateExtras(next);
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_EXTRAS', payload: next }));
        }
      }
    }
  };

  const handleUpdateMedicationProfile = (profile: MedicationProfile) => {
    handleUpdateExtras({ ...extras, medicationProfile: profile });
  };

  const handleSaveReminders = (reminders: ReminderSettings) => {
    handleUpdateExtras({ ...extras, reminders });
  };

  const handleToggleUnit = async (newUnit: UnitSystem) => {
    setUnit(newUnit);
    if (activeLocalProfile) {
      handleUpdateLocalProfile({ ...activeLocalProfile, unitPreference: newUnit });
    }
    saveUnit(newUnit);
    if (user) {
      if (!navigator.onLine) {
        setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_SETTINGS', payload: { unitPreference: newUnit } }));
        return;
      }
      try {
        await api.updateSettings({ unitPreference: newUnit });
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_SETTINGS', payload: { unitPreference: newUnit } }));
        }
      }
    }
  };

  const handleAddRecord = async (newRec: WeightRecord) => {
    const updated = [...records, newRec].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    setRecords(updated);
    if (activeLocalProfile) {
      saveProfileRecords(activeLocalProfile.id, updated);
    }
    saveRecords(updated);

    if (user) {
      if (!navigator.onLine) {
        setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'ADD_RECORD', payload: newRec }));
        return;
      }
      try {
        await api.addRecord(newRec);
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'ADD_RECORD', payload: newRec }));
        }
      }
    }
  };

  const handleDeleteRecord = async (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    if (activeLocalProfile) {
      saveProfileRecords(activeLocalProfile.id, updated);
    }
    saveRecords(updated);

    if (user) {
      if (!navigator.onLine) {
        setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'DELETE_RECORD', payload: { id } }));
        return;
      }
      try {
        await api.deleteRecord(id);
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'DELETE_RECORD', payload: { id } }));
        }
      }
    }
  };

  const handleImportRecords = async (newRecords: WeightRecord[]) => {
    const merged = [...records, ...newRecords].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    setRecords(merged);
    if (activeLocalProfile) {
      saveProfileRecords(activeLocalProfile.id, merged);
    }
    saveRecords(merged);

    if (user) {
      if (!navigator.onLine) {
        setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'IMPORT_RECORDS', payload: newRecords }));
        return;
      }
      try {
        await api.importRecords(newRecords);
        const refreshed = await api.getRecords();
        setRecords(refreshed);
        saveRecords(refreshed);
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'IMPORT_RECORDS', payload: newRecords }));
        }
      }
    }
  };

  const handleSaveGoal = async (newGoal: GoalTarget) => {
    setGoal(newGoal);
    if (activeLocalProfile) {
      saveProfileGoal(activeLocalProfile.id, newGoal);
    }
    saveGoalTarget(newGoal);

    if (user) {
      if (!navigator.onLine) {
        setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_GOAL', payload: newGoal }));
        return;
      }
      try {
        await api.updateGoal(newGoal);
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          setPendingSyncCount(enqueueSyncOp({ userId: user.id, type: 'UPDATE_GOAL', payload: newGoal }));
        }
      }
    }
  };

  const openAuthModalWithMode = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const latestRecord = records.length > 0 ? records[records.length - 1] : undefined;
  const previousRecord = records.length > 1 ? records[records.length - 2] : undefined;
  const effectiveHeightCm =
    (offlineMobile ? activeLocalProfile?.heightCm : user?.defaultHeightCm) ||
    latestRecord?.height ||
    176;

  const handleOpenClinicianReport = () => {
    openClinicianReport({
      userName: offlineMobile ? (activeLocalProfile?.name || 'Local Profile') : (user ? user.name : 'Demo Profile'),
      records,
      goal,
      unit,
      heightCm: effectiveHeightCm,
      extras,
    });
  };

  // Unified Mobile App: First-launch offline profile setup (no email needed; optional Cloud Sign In)
  if (offlineMobile && !activeLocalProfile && !user) {
    return (
      <>
        <LocalProfileModal
          isOpen={!isAuthModalOpen}
          forceCreate={true}
          profiles={localProfiles}
          activeProfile={null}
          onClose={() => {}}
          onSelectProfile={handleSelectLocalProfile}
          onCreateProfile={handleCreateLocalProfile}
          onUpdateProfile={handleUpdateLocalProfile}
          onDeleteProfile={handleDeleteLocalProfile}
          onOpenCloudAuth={() => openAuthModalWithMode('login')}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          initialMode={authMode}
        />
      </>
    );
  }

  // Offline Mobile Mode: 4-Digit PIN Lock Screen
  if (offlineMobile && activeLocalProfile?.pin && !isPinUnlocked) {
    return (
      <>
        <PinLockScreen
          profile={activeLocalProfile}
          onUnlock={() => setIsPinUnlocked(true)}
          hasOtherProfiles={localProfiles.length > 1}
          onSwitchProfile={() => setIsLocalProfileModalOpen(true)}
        />
        <LocalProfileModal
          isOpen={isLocalProfileModalOpen}
          profiles={localProfiles}
          activeProfile={activeLocalProfile}
          onClose={() => setIsLocalProfileModalOpen(false)}
          onSelectProfile={handleSelectLocalProfile}
          onCreateProfile={handleCreateLocalProfile}
          onUpdateProfile={handleUpdateLocalProfile}
          onDeleteProfile={handleDeleteLocalProfile}
        />
      </>
    );
  }

  // Logged-out Online Mobile App users go straight to Login/SignUp (no marketing landing page)
  if (isMobileApp && !offlineMobile && !authLoading && !user && !isDemoPreview) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          background: 'var(--bg-surface)',
        }}
      >
        <AuthModal
          isOpen={true}
          onClose={() => {
            setIsDemoPreview(true);
            setActiveSection('overview');
            setActiveSubTab('trend');
          }}
          initialMode={authMode}
        />
      </div>
    );
  }

  // Logged-out Web users see the clean data-free HomePage (with Login/SignUp & optional Demo Preview)
  if (!isMobileApp && !offlineMobile && !authLoading && !user && !isDemoPreview) {
    return (
      <>
        <HomePage
          isAuthenticated={false}
          standalone={true}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenLogin={() => openAuthModalWithMode('login')}
          onOpenSignup={() => openAuthModalWithMode('signup')}
          onEnterDemoPreview={() => {
            setIsDemoPreview(true);
            setActiveSection('overview');
            setActiveSubTab('trend');
          }}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          initialMode={authMode}
        />
      </>
    );
  }

  const activeNavConfig = NAV_STRUCTURE.find((s) => s.id === activeSection) || NAV_STRUCTURE[0];
  const activeSubConfig = activeNavConfig.subItems.find((sub) => sub.id === activeSubTab);

  return (
    <div className={`app-shell ${privacyMode ? 'privacy-mode' : ''}`}>
      {/* Unified Collapsible Icon Navigation Rail (Desktop & Mobile) */}
      <NestedSidebar
        activeSection={activeSection}
        activeSubTab={activeSubTab}
        onSelectSection={handleSelectSection}
        onSelectSubTab={handleSelectSectionAndSubTab}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((c) => !c)}
        onCollapse={() => setIsSidebarCollapsed(true)}
        onExpand={() => setIsSidebarCollapsed(false)}
        unit={unit}
        onToggleUnit={handleToggleUnit}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenGoalModal={() => setIsGoalModalOpen(true)}
        onOpenAuthModal={openAuthModalWithMode}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onOpenImportModal={() => setIsImportModalOpen(true)}
        onOpenRemindersModal={() => setIsRemindersModalOpen(true)}
        onOpenClinicianReport={handleOpenClinicianReport}
        records={records}
        isOnline={isOnline}
        isSyncing={isSyncing}
        pendingSyncCount={pendingSyncCount}
        onSyncNow={syncPendingChanges}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={handleInstallPwa}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode((p) => !p)}
        offlineMobileMode={offlineMobile}
        hideHomeNav={isMobileApp}
        activeLocalProfile={activeLocalProfile}
        onOpenLocalProfileModal={() => setIsLocalProfileModalOpen(true)}
        onLockProfile={() => setIsPinUnlocked(false)}
      />

      {/* Headerless Scrollable Main Canvas */}
      <div className={`app-workspace ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <main className="app-main-content">
          {/* Clean Inline Page Heading */}
          <div className="page-inline-header">
            <div className="page-inline-title-wrap">
              <h1 className="page-inline-title">
                {activeNavConfig.label}
                {activeSubConfig && (
                  <span className="page-inline-sub">{activeSubConfig.label}</span>
                )}
              </h1>
            </div>

            <button
              type="button"
              className="btn-primary mobile-quick-add"
              onClick={() => setIsAddModalOpen(true)}
              style={{ padding: '7px 12px', fontSize: '0.8rem' }}
            >
              <Plus size={15} /> Log
            </button>
          </div>

          <div key={`${activeSection}-${activeSubTab}`} className="section-animate">

          {/* Offline Notice (Web PWA only) */}
          {!offlineMobile && !isOnline && (
            <div
              className="neu-inset-sm"
              style={{
                padding: '9px 14px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.82rem',
                color: 'var(--accent-amber)',
              }}
            >
              <WifiOff size={15} />
              <span>
                <strong>Offline Mode</strong> — changes are saved locally and will sync when back online
                {pendingSyncCount > 0 ? ` (${pendingSyncCount} queued).` : '.'}
              </span>
            </div>
          )}

          {/* ==================== 0. HOME (Data-Free Overview) ==================== */}
          {activeSection === 'home' && (
            <HomePage
              isAuthenticated={Boolean(user) || offlineMobile}
              standalone={false}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              onOpenLogin={() => openAuthModalWithMode('login')}
              onOpenSignup={() => openAuthModalWithMode('signup')}
              onGoToDashboard={() => handleSelectSectionAndSubTab('overview', 'trend')}
            />
          )}

          {/* ==================== 1. OVERVIEW ==================== */}
          {activeSection === 'overview' && activeSubTab === 'trend' && (
            <div className="section-stack">
              <ForecastAnalyticsReport
                records={records}
                goal={goal}
                unit={unit}
                defaultHeightCm={effectiveHeightCm}
                medicationProfile={extras.medicationProfile}
                onUpdateMedicationProfile={handleUpdateMedicationProfile}
                activeView="trend"
              />
              <WeightGoalChart records={records} goal={goal} unit={unit} />
              <SmartAlertsBar
                records={records}
                goal={goal}
                unit={unit}
                extras={extras}
                heightCm={effectiveHeightCm}
              />
            </div>
          )}

          {activeSection === 'overview' && activeSubTab === 'velocity' && (
            <div className="section-stack">
              <ForecastAnalyticsReport
                records={records}
                goal={goal}
                unit={unit}
                defaultHeightCm={effectiveHeightCm}
                medicationProfile={extras.medicationProfile}
                onUpdateMedicationProfile={handleUpdateMedicationProfile}
                activeView="velocity"
              />
            </div>
          )}

          {activeSection === 'overview' && activeSubTab === 'forecast' && (
            <div className="section-stack">
              <ForecastAnalyticsReport
                records={records}
                goal={goal}
                unit={unit}
                defaultHeightCm={effectiveHeightCm}
                medicationProfile={extras.medicationProfile}
                onUpdateMedicationProfile={handleUpdateMedicationProfile}
                activeView="forecast"
              />
            </div>
          )}

          {/* ==================== 2. PERSONAL ==================== */}
          {activeSection === 'personal' && activeSubTab === 'goals' && (
            <div className="section-stack">
              <div className="privacy-sensitive">
                <GoalProgressCard
                  goal={goal}
                  currentRecord={latestRecord}
                  previousRecord={previousRecord}
                  unit={unit}
                  onEditGoal={() => setIsGoalModalOpen(true)}
                />
              </div>
              <div className="privacy-sensitive">
                <MetricStatCards
                  latestRecord={latestRecord}
                  previousRecord={previousRecord}
                  unit={unit}
                />
              </div>
            </div>
          )}

          {activeSection === 'personal' && activeSubTab === 'composition' && (
            <div className="section-stack">
              <AnalyticsCharts records={records} unit={unit} />
              <ForecastAnalyticsReport
                records={records}
                goal={goal}
                unit={unit}
                defaultHeightCm={effectiveHeightCm}
                medicationProfile={extras.medicationProfile}
                onUpdateMedicationProfile={handleUpdateMedicationProfile}
                activeView="muscle"
              />
            </div>
          )}

          {activeSection === 'personal' && activeSubTab === 'tdee' && (
            <div className="section-stack">
              <Glp1WellnessTab
                extras={extras}
                onUpdateExtras={handleUpdateExtras}
                latestRecord={latestRecord}
                goal={goal}
                unit={unit}
                heightCm={effectiveHeightCm}
                activeSubTab="tdee"
              />
            </div>
          )}

          {activeSection === 'personal' && activeSubTab === 'measurements' && (
            <div className="section-stack">
              <Glp1WellnessTab
                extras={extras}
                onUpdateExtras={handleUpdateExtras}
                latestRecord={latestRecord}
                goal={goal}
                unit={unit}
                heightCm={effectiveHeightCm}
                activeSubTab="measurements"
              />
            </div>
          )}

          {/* ==================== 3. GLP-1 ==================== */}
          {activeSection === 'glp1' && activeSubTab === 'shots' && (
            <div className="section-stack">
              <Glp1WellnessTab
                extras={extras}
                onUpdateExtras={handleUpdateExtras}
                latestRecord={latestRecord}
                goal={goal}
                unit={unit}
                heightCm={effectiveHeightCm}
                activeSubTab="shots"
              />
            </div>
          )}

          {activeSection === 'glp1' && activeSubTab === 'levels' && (
            <div className="section-stack">
              <Glp1LevelsTab
                extras={extras}
                records={records}
                unit={unit}
              />
            </div>
          )}

          {activeSection === 'glp1' && activeSubTab === 'symptoms' && (
            <div className="section-stack">
              <Glp1WellnessTab
                extras={extras}
                onUpdateExtras={handleUpdateExtras}
                latestRecord={latestRecord}
                goal={goal}
                unit={unit}
                heightCm={effectiveHeightCm}
                activeSubTab="symptoms"
              />
            </div>
          )}

          {activeSection === 'glp1' && (activeSubTab === 'forecast' || activeSubTab === 'dose') && (
            <div className="section-stack">
              <ForecastAnalyticsReport
                records={records}
                goal={goal}
                unit={unit}
                defaultHeightCm={effectiveHeightCm}
                medicationProfile={extras.medicationProfile}
                onUpdateMedicationProfile={handleUpdateMedicationProfile}
                activeView="dose"
              />
            </div>
          )}

          {/* ==================== 4. PHOTOS ==================== */}
          {activeSection === 'photos' && (
            <div className="section-stack">
              <ProgressPhotosTab
                latestRecord={latestRecord}
                unit={unit}
                activeSubTab={activeSubTab === 'saved' ? 'saved' : 'timeline'}
              />
            </div>
          )}

          {/* ==================== 5. HISTORY ==================== */}
          {activeSection === 'history' && (
            <div className="section-stack">
              <DataTable
                records={records}
                unit={unit}
                onDeleteRecord={handleDeleteRecord}
                viewMode={activeSubTab === 'milestones' ? 'milestones' : 'log'}
              />
            </div>
          )}
          </div>

          {/* Subtle Footer */}
          <footer style={{ textAlign: 'center', marginTop: '32px', color: 'var(--text-subtle)', fontSize: '0.76rem' }}>
            FitPulse Pro • {offlineMobile ? `Offline Mobile (${activeLocalProfile?.name})` : user ? `${user.email} (Cloud Sync)` : 'Preview Mode (70 entries / 6 months)'}
          </footer>
        </main>
      </div>

      {/* Modals */}
      <AddRecordModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddRecord={handleAddRecord}
        unit={unit}
        defaultHeightCm={effectiveHeightCm}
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

      <CsvImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onConfirmImport={handleImportRecords}
        defaultHeightCm={effectiveHeightCm}
        unit={unit}
      />

      <RemindersModal
        isOpen={isRemindersModalOpen}
        onClose={() => setIsRemindersModalOpen(false)}
        reminders={extras.reminders}
        onSaveReminders={handleSaveReminders}
      />

      {offlineMobile && (
        <LocalProfileModal
          isOpen={isLocalProfileModalOpen}
          profiles={localProfiles}
          activeProfile={activeLocalProfile}
          onClose={() => setIsLocalProfileModalOpen(false)}
          onSelectProfile={handleSelectLocalProfile}
          onCreateProfile={handleCreateLocalProfile}
          onUpdateProfile={handleUpdateLocalProfile}
          onDeleteProfile={handleDeleteLocalProfile}
        />
      )}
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
