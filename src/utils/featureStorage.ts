import { ThemeMode, UserExtras } from '../types/health';

const EXTRAS_KEY = 'fitpulse_user_extras_v2';
const THEME_KEY = 'fitpulse_theme_v2';
const PRIVACY_KEY = 'fitpulse_privacy_v1';

export function getDefaultExtras(): UserExtras {
  const today = new Date().toISOString().slice(0, 10);
  return {
    medicationProfile: {
      medication: 'none',
      currentDoseMg: 2.5,
      doseStartDate: today,
      shotIntervalDays: 7,
    },
    shotLogs: [],
    symptoms: [],
    measurements: [],
    reminders: {
      enabled: false,
      shotDayOfWeek: 0,
      shotTime: '09:00',
      weighInEnabled: false,
      weighInTime: '07:30',
    },
    tdeeProfile: {
      age: 32,
      sex: 'male',
      activityMultiplier: 1.375,
      calorieDeficit: 500,
    },
  };
}

export function loadExtras(): UserExtras | null {
  try {
    const raw = localStorage.getItem(EXTRAS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return { ...getDefaultExtras(), ...parsed };
  } catch {
    return null;
  }
}

export function saveExtras(extras: UserExtras): void {
  try {
    localStorage.setItem(EXTRAS_KEY, JSON.stringify(extras));
  } catch (e) {
    console.error('Failed to save extras locally', e);
  }
}

export function loadTheme(): ThemeMode {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadPrivacyMode(): boolean {
  try {
    return localStorage.getItem(PRIVACY_KEY) === 'true';
  } catch {
    return false;
  }
}

export function savePrivacyMode(enabled: boolean): void {
  try {
    localStorage.setItem(PRIVACY_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}
