import { GoalTarget, UnitSystem, WeightRecord } from '../types/health';
import { parseSamsungCsv } from './csvParser';

const STORAGE_KEY_RECORDS = 'health_tracker_records_v4';
const STORAGE_KEY_GOAL = 'health_tracker_goal_v4';
const STORAGE_KEY_UNIT = 'health_tracker_unit_v4';

// Purge legacy v3 guest keys so old personal data never reappears without login
export function purgeLegacyGuestStorage(): void {
  try {
    localStorage.removeItem('health_tracker_records_v3');
    localStorage.removeItem('health_tracker_goal_v3');
    localStorage.removeItem('health_tracker_unit_v3');
    localStorage.removeItem('fitpulse_user_extras_v1');
  } catch {
    // ignore
  }
}

export const DEFAULT_RAW_CSV = ``;

export function loadRecords(): WeightRecord[] {
  try {
    const json = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (json) {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to load records from localStorage', e);
  }
  return [];
}

export function saveRecords(records: WeightRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
  } catch (e) {
    console.error('Failed to save records to localStorage', e);
  }
}

export function loadGoalTarget(records: WeightRecord[]): GoalTarget {
  try {
    const json = localStorage.getItem(STORAGE_KEY_GOAL);
    if (json) {
      return JSON.parse(json);
    }
  } catch (e) {
    console.error('Failed to load goal target from localStorage', e);
  }

  const startWeight = records.length > 0 ? records[0].weight : 186.0;
  const startDate = records.length > 0 ? records[0].startTime.split(' ')[0] : '2026-03-01';
  
  const defaultGoal: GoalTarget = {
    startWeight,
    targetWeight: 90.0, // 90 kg target
    startDate,
    targetDate: '2026-12-31',
    unit: 'kg'
  };

  saveGoalTarget(defaultGoal);
  return defaultGoal;
}

export function saveGoalTarget(goal: GoalTarget): void {
  try {
    localStorage.setItem(STORAGE_KEY_GOAL, JSON.stringify(goal));
  } catch (e) {
    console.error('Failed to save goal target', e);
  }
}

export function loadUnit(): UnitSystem {
  try {
    const u = localStorage.getItem(STORAGE_KEY_UNIT);
    if (u === 'lbs' || u === 'kg') return u;
  } catch (e) {
    console.error('Failed to load unit system', e);
  }
  return 'kg';
}

export function saveUnit(unit: UnitSystem): void {
  try {
    localStorage.setItem(STORAGE_KEY_UNIT, unit);
  } catch (e) {
    console.error('Failed to save unit system', e);
  }
}

export function kgToLbs(kg: number): number {
  return parseFloat((kg * 2.20462).toFixed(1));
}

export function lbsToKg(lbs: number): number {
  return parseFloat((lbs / 2.20462).toFixed(1));
}

// Convert weight: records are natively stored in kg (e.g. 186.0 kg, 148.7 kg)
export function convertWeight(valKg: number, fromUnit: UnitSystem, toUnit: UnitSystem): number {
  if (fromUnit === toUnit) return valKg;
  if (fromUnit === 'kg' && toUnit === 'lbs') return kgToLbs(valKg);
  if (fromUnit === 'lbs' && toUnit === 'kg') return lbsToKg(valKg);
  return valKg;
}
