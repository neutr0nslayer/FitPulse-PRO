export interface WeightRecord {
  id: string;
  startTime: string; // ISO format: YYYY-MM-DD HH:mm:ss
  weight: number; // Stored in base metric (kg)
  height?: number; // cm
  bodyFat?: number; // %
  bodyFatMass?: number;
  muscleMass?: number;
  skeletalMuscleMass?: number;
  fatFreeMass?: number;
  basalMetabolicRate?: number;
  totalBodyWater?: number;
  comment?: string;
  bmi?: number;
}

export interface GoalTarget {
  startWeight: number;
  targetWeight: number;
  startDate: string;
  targetDate?: string;
  unit: 'lbs' | 'kg';
}

export type TimeFilter = '1D' | '1W' | '1M' | '1Y' | 'ALL';
export type UnitSystem = 'lbs' | 'kg';
export type ThemeMode = 'dark' | 'light';

export interface UnitConversion {
  weightUnit: string;
  heightUnit: string;
  weightMultiplier: number;
}

export type Glp1Medication = 'none' | 'ozempic' | 'mounjaro';

export const MEDICATION_DOSE_STEPS: Record<Exclude<Glp1Medication, 'none'>, number[]> = {
  ozempic: [0.25, 0.5, 1.0, 2.0],
  mounjaro: [2.5, 5.0, 7.5, 10.0, 12.5, 15.0],
};

export interface MedicationProfile {
  medication: Glp1Medication;
  currentDoseMg: number;
  doseStartDate: string; // YYYY-MM-DD
  shotIntervalDays: number; // typically 7
}

export type InjectionSite =
  | 'Abdomen Left'
  | 'Abdomen Right'
  | 'Thigh Left'
  | 'Thigh Right'
  | 'Arm Left'
  | 'Arm Right';

export const INJECTION_SITES: InjectionSite[] = [
  'Abdomen Left',
  'Abdomen Right',
  'Thigh Left',
  'Thigh Right',
  'Arm Left',
  'Arm Right',
];

export interface ShotLog {
  id: string;
  date: string; // YYYY-MM-DD
  medication: Exclude<Glp1Medication, 'none'>;
  doseMg: number;
  site: InjectionSite;
  notes?: string;
}

export interface SymptomEntry {
  id: string;
  date: string; // YYYY-MM-DD
  nausea: number; // 0-5
  fatigue: number; // 0-5
  appetiteSuppression: number; // 0-5
  energy: number; // 0-5
  notes?: string;
}

export interface BodyMeasurement {
  id: string;
  date: string; // YYYY-MM-DD
  waistCm?: number;
  hipCm?: number;
  chestCm?: number;
  neckCm?: number;
}

export interface ReminderSettings {
  enabled: boolean;
  shotDayOfWeek: number; // 0=Sun .. 6=Sat
  shotTime: string; // HH:mm
  weighInEnabled: boolean;
  weighInTime: string; // HH:mm
}

export interface TdeeProfile {
  age: number;
  sex: 'male' | 'female';
  activityMultiplier: number; // 1.2, 1.375, 1.55, 1.725
  calorieDeficit: number; // e.g. 500
}

export interface UserExtras {
  medicationProfile: MedicationProfile;
  shotLogs: ShotLog[];
  symptoms: SymptomEntry[];
  measurements: BodyMeasurement[];
  reminders: ReminderSettings;
  tdeeProfile: TdeeProfile;
}

export interface ProgressPhoto {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg?: number;
  label?: string;
  dataUrl: string;
  createdAt: number;
}
