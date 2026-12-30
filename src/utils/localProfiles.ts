import { GoalTarget, UnitSystem, UserExtras, WeightRecord } from '../types/health';
import { getDefaultExtras } from './featureStorage';

export interface LocalProfile {
  id: string;
  name: string;
  heightCm: number;
  unitPreference: UnitSystem;
  pin?: string; // Optional 4-digit numeric PIN (e.g. "1234")
  createdAt: string;
}

const PROFILES_KEY = 'fitpulse_local_profiles_v1';
const ACTIVE_PROFILE_KEY = 'fitpulse_active_profile_id_v1';

export function isOfflineMobileMode(): boolean {
  return import.meta.env.VITE_OFFLINE_MOBILE === 'true';
}

export function isMobileAppBuild(): boolean {
  return (
    import.meta.env.VITE_OFFLINE_MOBILE === 'true' ||
    import.meta.env.MODE === 'mobile' ||
    import.meta.env.MODE === 'mobile-online'
  );
}

export function loadLocalProfiles(): LocalProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalProfiles(profiles: LocalProfile[]): void {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export function getActiveProfileId(): string | null {
  return localStorage.getItem(ACTIVE_PROFILE_KEY);
}

export function setActiveProfileId(id: string | null): void {
  if (id) localStorage.setItem(ACTIVE_PROFILE_KEY, id);
  else localStorage.removeItem(ACTIVE_PROFILE_KEY);
}

export function createLocalProfile(input: {
  name: string;
  heightCm: number;
  unitPreference: UnitSystem;
  startWeight: number;
  targetWeight: number;
  pin?: string;
}): LocalProfile {
  const cleanPin = input.pin && /^\d{4}$/.test(input.pin) ? input.pin : undefined;
  const profile: LocalProfile = {
    id: `prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim() || 'My Profile',
    heightCm: input.heightCm || 175,
    unitPreference: input.unitPreference,
    pin: cleanPin,
    createdAt: new Date().toISOString(),
  };

  const profiles = loadLocalProfiles();
  profiles.push(profile);
  saveLocalProfiles(profiles);

  // Initialize baseline goal & initial weight record for this profile
  const today = new Date().toISOString().slice(0, 10);
  const targetDate = new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);
  const goal: GoalTarget = {
    startWeight: input.startWeight,
    targetWeight: input.targetWeight,
    startDate: today,
    targetDate,
    unit: input.unitPreference,
  };
  saveProfileGoal(profile.id, goal);

  const startWeightKg =
    input.unitPreference === 'lbs'
      ? parseFloat((input.startWeight / 2.20462).toFixed(1))
      : parseFloat(input.startWeight.toFixed(1));
  const hm = profile.heightCm / 100;
  const bmi = parseFloat((startWeightKg / (hm * hm)).toFixed(1));
  const initialRecord: WeightRecord = {
    id: `rec-${Date.now()}`,
    startTime: new Date().toISOString().replace('T', ' ').slice(0, 19) + '.000',
    weight: startWeightKg,
    height: profile.heightCm,
    bmi,
    comment: 'Initial Baseline',
  };
  saveProfileRecords(profile.id, [initialRecord]);
  saveProfileExtras(profile.id, getDefaultExtras());

  return profile;
}

export function updateLocalProfile(updated: LocalProfile): LocalProfile[] {
  const profiles = loadLocalProfiles().map((p) => (p.id === updated.id ? updated : p));
  saveLocalProfiles(profiles);
  return profiles;
}

export function deleteLocalProfile(id: string): LocalProfile[] {
  const profiles = loadLocalProfiles().filter((p) => p.id !== id);
  saveLocalProfiles(profiles);
  localStorage.removeItem(`fitpulse_prof_${id}_records`);
  localStorage.removeItem(`fitpulse_prof_${id}_goal`);
  localStorage.removeItem(`fitpulse_prof_${id}_extras`);
  return profiles;
}

export function loadProfileRecords(profileId: string): WeightRecord[] {
  try {
    const raw = localStorage.getItem(`fitpulse_prof_${profileId}_records`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveProfileRecords(profileId: string, records: WeightRecord[]): void {
  localStorage.setItem(`fitpulse_prof_${profileId}_records`, JSON.stringify(records));
}

export function loadProfileGoal(profileId: string, records: WeightRecord[]): GoalTarget {
  try {
    const raw = localStorage.getItem(`fitpulse_prof_${profileId}_goal`);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const startWeight = records.length > 0 ? records[0].weight : 85;
  return {
    startWeight,
    targetWeight: Math.max(50, startWeight - 10),
    startDate: new Date().toISOString().slice(0, 10),
    targetDate: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
    unit: 'kg',
  };
}

export function saveProfileGoal(profileId: string, goal: GoalTarget): void {
  localStorage.setItem(`fitpulse_prof_${profileId}_goal`, JSON.stringify(goal));
}

export function loadProfileExtras(profileId: string): UserExtras {
  try {
    const raw = localStorage.getItem(`fitpulse_prof_${profileId}_extras`);
    if (raw) return { ...getDefaultExtras(), ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return getDefaultExtras();
}

export function saveProfileExtras(profileId: string, extras: UserExtras): void {
  localStorage.setItem(`fitpulse_prof_${profileId}_extras`, JSON.stringify(extras));
}
