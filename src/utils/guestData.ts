import {
  BodyMeasurement,
  GoalTarget,
  INJECTION_SITES,
  ShotLog,
  SymptomEntry,
  UserExtras,
  WeightRecord,
} from '../types/health';

// Deterministic Mulberry32 PRNG so guest preview always shows the exact same 70-entry 6-month dataset
function createSeededRandom(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateTime(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.000`;
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export interface GuestDemoBundle {
  records: WeightRecord[];
  goal: GoalTarget;
  extras: UserExtras;
}

export function generateGuestRandomBundle(): GuestDemoBundle {
  const rng = createSeededRandom(20260701);
  const rand = (min: number, max: number) => min + rng() * (max - min);

  // Fixed anchor to today's date (date-only) spanning exactly 6 months (~180 days) with exactly 70 entries
  const now = new Date();
  now.setHours(8, 15, 0, 0);

  const heightCm = 176;
  const h2 = (heightCm / 100) * (heightCm / 100);
  const startWeightKg = 104.5;
  const endWeightKg = 86.8;
  const targetWeightKg = 76.0;
  const startBf = 31.4;
  const endBf = 22.8;

  const daysBack = 180; // 6 months
  const count = 70; // exactly 70 entries

  const offsets = new Set<number>([0, 2, 4, 7, 10, 14, 180]);
  while (offsets.size < count) {
    offsets.add(Math.floor(rng() * daysBack));
  }
  const sortedOffsets = Array.from(offsets).sort((a, b) => b - a);

  const milestoneNotes: Record<number, string> = {
    0: 'Started Mounjaro 2.5 mg (1st shot)',
    14: 'Stepped up to Mounjaro 5.0 mg',
    30: 'Stepped up to Mounjaro 7.5 mg',
    48: 'Stepped up to Mounjaro 10.0 mg',
  };
  const casualNotes = [
    'Morning weigh-in',
    'High-protein week',
    'After strength training',
    'Good hydration',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
  ];

  const records: WeightRecord[] = sortedOffsets.map((daysAgo, idx) => {
    const progress = sortedOffsets.length > 1 ? idx / (sortedOffsets.length - 1) : 1;
    const eased = 1 - Math.pow(1 - progress, 1.32);
    const d = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    d.setHours(Math.floor(rand(6, 9)), Math.floor(rand(0, 59)), Math.floor(rand(0, 59)), 0);

    const w = round1(startWeightKg + (endWeightKg - startWeightKg) * eased + rand(-0.65, 0.65));
    const bmi = round1(w / h2);
    const bodyFat = round1(Math.max(12, Math.min(42, startBf + (endBf - startBf) * eased + rand(-0.4, 0.4))));
    const bodyFatMass = round1(w * (bodyFat / 100));
    const fatFreeMass = round1(w - bodyFatMass);
    const muscleMass = round1(fatFreeMass * rand(0.89, 0.915));
    const skeletalMuscleMass = round1(w * rand(0.41, 0.445));
    const totalBodyWater = round1(fatFreeMass * rand(0.71, 0.735));
    const basalMetabolicRate = Math.round(370 + 21.6 * fatFreeMass + rand(-18, 18));
    const comment = milestoneNotes[idx] || casualNotes[Math.floor(rng() * casualNotes.length)];

    return {
      id: `demo-rec-${idx + 1}`,
      startTime: formatDateTime(d),
      weight: w,
      height: heightCm,
      bodyFat,
      bodyFatMass,
      muscleMass,
      skeletalMuscleMass,
      fatFreeMass,
      basalMetabolicRate,
      totalBodyWater,
      comment,
      bmi,
    };
  });

  const firstDateStr = records[0].startTime.split(' ')[0];
  const targetDateObj = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);

  const goal: GoalTarget = {
    startWeight: startWeightKg,
    targetWeight: targetWeightKg,
    startDate: firstDateStr,
    targetDate: formatDate(targetDateObj),
    unit: 'kg',
  };

  const shotLogs: ShotLog[] = [];
  for (let w = 9; w >= 0; w--) {
    const shotDate = new Date(now.getTime() - (w * 7 + 2) * 24 * 60 * 60 * 1000);
    const doseMg = w >= 8 ? 5.0 : w >= 5 ? 7.5 : 10.0;
    shotLogs.push({
      id: `demo-shot-${w}`,
      date: formatDate(shotDate),
      medication: 'mounjaro',
      doseMg,
      site: INJECTION_SITES[(9 - w) % INJECTION_SITES.length],
      notes: w === 4 ? 'Titrated up to 10.0 mg' : undefined,
    });
  }

  const symptoms: SymptomEntry[] = [];
  for (let i = 9; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 6 * 24 * 60 * 60 * 1000);
    symptoms.push({
      id: `demo-sym-${i}`,
      date: formatDate(d),
      nausea: Math.round(rand(0, 2)),
      fatigue: Math.round(rand(1, 2.5)),
      appetiteSuppression: Math.round(rand(3, 5)),
      energy: Math.round(rand(3, 5)),
      notes: i === 0 ? 'Steady on current dose' : undefined,
    });
  }

  const measurements: BodyMeasurement[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 28 * 24 * 60 * 60 * 1000);
    const prog = (5 - i) / 5;
    measurements.push({
      id: `demo-meas-${i}`,
      date: formatDate(d),
      waistCm: round1(106.0 - prog * 11.5),
      hipCm: round1(111.0 - prog * 7.8),
      chestCm: round1(108.5 - prog * 6.5),
      neckCm: round1(41.0 - prog * 2.1),
    });
  }

  const doseStartDate = formatDate(new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000));

  const extras: UserExtras = {
    medicationProfile: {
      medication: 'mounjaro',
      currentDoseMg: 10.0,
      doseStartDate,
      shotIntervalDays: 7,
    },
    shotLogs,
    symptoms,
    measurements,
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

  return { records, goal, extras };
}
