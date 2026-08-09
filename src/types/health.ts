export interface WeightRecord {
  id: string;
  startTime: string; // ISO format: YYYY-MM-DD HH:mm:ss
  weight: number; // Stored in user's active unit or base metric (kg/lbs)
  height?: number; // cm or inches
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

export interface UnitConversion {
  weightUnit: string;
  heightUnit: string;
  weightMultiplier: number; // to convert kg -> active unit if needed
}
