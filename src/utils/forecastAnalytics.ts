import { GoalTarget, UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from './storage';

export interface DailyPoint {
  dateStr: string; // YYYY-MM-DD
  timestamp: number;
  dayIndex: number; // days from first record
  weightKg: number;
  bmi: number;
  cumulativeChangeKg: number;
  cumulativeChangePct: number;
  rolling14dKg: number;
  comment?: string;
}

export interface MonthlyLossPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g. "Jul 2026"
  lossKg: number;
}

export interface VelocityPoint {
  dateStr: string;
  rateKgPerWeek: number;
}

export interface WeeklyLossPoint {
  dateStr: string;
  lossKg: number;
  ma4Kg: number;
}

export interface BacktestRow {
  model: string;
  maeKg: number;
  rmseKg: number;
  finalDayErrorKg: number;
}

export interface ForecastPoint {
  dateStr: string;
  dayFromNow: number;
  expKg: number;
  expUpperKg: number;
  expLowerKg: number;
  momentum60Kg: number;
  fullLinearKg: number;
  reset80Kg: number | null;
  reset80UpperKg: number | null;
  reset80LowerKg: number | null;
  reset50Kg: number | null;
  reset50UpperKg: number | null;
  reset50LowerKg: number | null;
  velocityKgPerWk: number;
}

export interface MilestoneETA {
  label: string;
  targetWeightKg: number;
  targetBmi: number;
  expEtaDate: string | null;
  expDaysFromNow: number | null;
  momEtaDate: string | null;
  momDaysFromNow: number | null;
}

export interface ResetTriggerInfo {
  label: string;
  thresholdKgPerWk: number;
  triggerDate: string | null;
  daysFromNow: number | null;
  estWeightKg: number | null;
  predictedRateKgPerWk: number;
  action: string;
}

export interface BmiZone {
  label: string;
  minKg: number;
  maxKg: number;
  color: string;
}

export interface ReportAnalytics {
  hasEnoughData: boolean;
  forecastMonths: number;
  forecastDays: number;
  startDate: string;
  endDate: string;
  totalDays: number;
  totalWeeks: number;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  startBmi: number;
  currentBmi: number;
  totalLostKg: number;
  totalLostPct: number;
  avgPaceKgPerWeek: number;
  dailyPoints: DailyPoint[];
  bmiZones: BmiZone[];
  monthlyLoss: MonthlyLossPoint[];
  monthlyMeanKg: number;
  trailing4wVelocity: VelocityPoint[];
  weeklyLoss: WeeklyLossPoint[];
  weeklyMeanKg: number;
  backtestWindowDays: number;
  backtest: BacktestRow[];
  expParams: {
    asymptoteKg: number;
    w0Kg: number;
    k: number;
    halfLifeDays: number;
    residualStdKg: number;
    currentVelocityKgPerWk: number;
    projected540dKg: number;
  };
  historyFitPoints: { dateStr: string; expKg: number }[];
  forecastPoints: ForecastPoint[];
  milestones: MilestoneETA[];
  resetTriggers: {
    current: ResetTriggerInfo;
    early80: ResetTriggerInfo;
    plateau50: ResetTriggerInfo;
  };
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDateStr(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateOnly(startTime: string): number {
  const datePart = startTime.split(/[T ]/)[0];
  const [y, m, d] = datePart.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0).getTime();
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m - 1) % 12]} ${y}`;
}

// Ordinary Least Squares: y = a + b * x
function fitLinear(xs: number[], ys: number[]): { a: number; b: number } {
  const n = xs.length;
  if (n === 0) return { a: 0, b: 0 };
  if (n === 1) return { a: ys[0], b: 0 };
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
    sumXY += xs[i] * ys[i];
    sumXX += xs[i] * xs[i];
  }
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-12) return { a: sumY / n, b: 0 };
  const b = (n * sumXY - sumX * sumY) / denom;
  const a = (sumY - b * sumX) / n;
  return { a, b };
}

// Solve 3x3 linear system A * c = rhs via Gaussian elimination
function solve3x3(A: number[][], rhs: number[]): number[] {
  const M = A.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const diag = M[col][col];
    if (Math.abs(diag) < 1e-12) return [rhs[0], 0, 0];
    for (let j = col; j < 4; j++) M[col][j] /= diag;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j < 4; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return [M[0][3], M[1][3], M[2][3]];
}

// Ridge Polynomial Degree 2: y = c0 + c1*u + c2*u^2 where u = x / scale
function fitPoly2Ridge(xs: number[], ys: number[], scale: number, lambda = 0.05) {
  const s = Math.max(1, scale);
  const A = [
    [0, 0, 0],
    [0, lambda, 0],
    [0, 0, lambda],
  ];
  const rhs = [0, 0, 0];
  for (let i = 0; i < xs.length; i++) {
    const u = xs[i] / s;
    const phi = [1, u, u * u];
    for (let r = 0; r < 3; r++) {
      rhs[r] += phi[r] * ys[i];
      for (let c = 0; c < 3; c++) {
        A[r][c] += phi[r] * phi[c];
      }
    }
  }
  const [c0, c1, c2] = solve3x3(A, rhs);
  return (x: number) => {
    const u = x / s;
    return c0 + c1 * u + c2 * u * u;
  };
}

// Fit Exponential Decay: W(t) = A + (W0 - A) * exp(-k * t)
// Given (A, k), W0 has a closed-form least-squares solution!
function fitExpDecay(xs: number[], ys: number[], minPhysiologicalKg: number) {
  const n = xs.length;
  if (n < 2) {
    const w0 = ys[0] || 80;
    return { asymptoteKg: Math.max(minPhysiologicalKg, w0 - 10), w0Kg: w0, k: 0.002, residualStdKg: 0.5 };
  }

  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const isLosing = ys[n - 1] <= ys[0];

  const aMin = Math.max(40, Math.min(minPhysiologicalKg, minY - 25));
  const aMax = isLosing ? Math.max(aMin + 2, minY - 2) : maxY + 25;

  let bestSSE = Infinity;
  let bestA = Math.max(minPhysiologicalKg, minY - 12);
  let bestK = 0.0025;
  let bestW0 = ys[0];

  const evalCandidate = (A: number, k: number) => {
    // W(t) - A = d * exp(-k * t), where d = W0 - A
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const e = Math.exp(-k * xs[i]);
      num += (ys[i] - A) * e;
      den += e * e;
    }
    if (den < 1e-12) return { sse: Infinity, w0: ys[0] };
    const d = num / den;
    const w0 = A + d;
    let sse = 0;
    for (let i = 0; i < n; i++) {
      const pred = A + d * Math.exp(-k * xs[i]);
      const diff = ys[i] - pred;
      sse += diff * diff;
    }
    return { sse, w0 };
  };

  // Coarse grid search
  const aSteps = 32;
  const kGrid = [
    0.0004, 0.0007, 0.001, 0.0014, 0.0018, 0.0022, 0.0027, 0.0033,
    0.004, 0.005, 0.0065, 0.0085, 0.011, 0.015, 0.02, 0.028
  ];

  for (let ai = 0; ai <= aSteps; ai++) {
    const A = aMin + ((aMax - aMin) * ai) / aSteps;
    for (const k of kGrid) {
      const { sse, w0 } = evalCandidate(A, k);
      if (sse < bestSSE) {
        bestSSE = sse;
        bestA = A;
        bestK = k;
        bestW0 = w0;
      }
    }
  }

  // Local refinement
  let stepA = (aMax - aMin) / aSteps;
  let stepK = bestK * 0.25;
  for (let iter = 0; iter < 8; iter++) {
    for (const dA of [-stepA, 0, stepA]) {
      const candA = Math.max(aMin, Math.min(aMax, bestA + dA));
      for (const dK of [-stepK, 0, stepK]) {
        const candK = Math.max(0.0002, Math.min(0.04, bestK + dK));
        const { sse, w0 } = evalCandidate(candA, candK);
        if (sse < bestSSE) {
          bestSSE = sse;
          bestA = candA;
          bestK = candK;
          bestW0 = w0;
        }
      }
    }
    stepA *= 0.5;
    stepK *= 0.5;
  }

  const residualStdKg = Math.sqrt(bestSSE / Math.max(1, n - 2));
  return {
    asymptoteKg: bestA,
    w0Kg: bestW0,
    k: bestK,
    residualStdKg: Math.max(0.25, residualStdKg),
  };
}

function evalErrors(actual: number[], predicted: number[]): { mae: number; rmse: number; finalErr: number } {
  if (actual.length === 0) return { mae: 0, rmse: 0, finalErr: 0 };
  let sumAbs = 0;
  let sumSq = 0;
  for (let i = 0; i < actual.length; i++) {
    const err = predicted[i] - actual[i];
    sumAbs += Math.abs(err);
    sumSq += err * err;
  }
  const n = actual.length;
  return {
    mae: sumAbs / n,
    rmse: Math.sqrt(sumSq / n),
    finalErr: predicted[n - 1] - actual[n - 1],
  };
}

export function computeReportAnalytics(
  records: WeightRecord[],
  goal: GoalTarget,
  defaultHeightCm = 178,
  forecastMonths = 18
): ReportAnalytics {
  const safeMonths = Math.max(1, Math.min(60, Math.round(forecastMonths || 18)));
  const forecastDays = Math.max(30, Math.round(safeMonths * 30.4375));
  const sorted = [...records].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  // Determine effective height
  const heightRec = [...sorted].reverse().find((r) => r.height && r.height > 50);
  const heightCm = heightRec?.height || defaultHeightCm || 178;
  const h2 = (heightCm / 100) * (heightCm / 100);

  const bmiZones: BmiZone[] = [
    { label: 'Normal (BMI 18.5–24.9)', minKg: 18.5 * h2, maxKg: 25 * h2, color: 'rgba(16, 185, 129, 0.12)' },
    { label: 'Overweight (BMI 25.0–29.9)', minKg: 25 * h2, maxKg: 30 * h2, color: 'rgba(6, 182, 212, 0.11)' },
    { label: 'Class I Obesity (30.0–34.9 • Moderate Risk)', minKg: 30 * h2, maxKg: 35 * h2, color: 'rgba(245, 158, 11, 0.13)' },
    { label: 'Class II Obesity (35.0–39.9 • High Risk)', minKg: 35 * h2, maxKg: 40 * h2, color: 'rgba(249, 115, 22, 0.14)' },
    { label: 'Class III Obesity (≥ 40.0 • Very High Risk)', minKg: 40 * h2, maxKg: 320, color: 'rgba(244, 63, 94, 0.14)' },
  ];

  if (sorted.length < 2) {
    const w = sorted[0]?.weight || 80;
    const dStr = sorted[0] ? toDateStr(parseDateOnly(sorted[0].startTime)) : toDateStr(Date.now());
    return {
      hasEnoughData: false,
      forecastMonths: safeMonths,
      forecastDays,
      startDate: dStr,
      endDate: dStr,
      totalDays: 0,
      totalWeeks: 0,
      heightCm,
      startWeightKg: w,
      currentWeightKg: w,
      startBmi: w / h2,
      currentBmi: w / h2,
      totalLostKg: 0,
      totalLostPct: 0,
      avgPaceKgPerWeek: 0,
      dailyPoints: [],
      bmiZones,
      monthlyLoss: [],
      monthlyMeanKg: 0,
      trailing4wVelocity: [],
      weeklyLoss: [],
      weeklyMeanKg: 0,
      backtestWindowDays: 30,
      backtest: [],
      expParams: {
        asymptoteKg: Math.max(50, 21 * h2),
        w0Kg: w,
        k: 0.002,
        halfLifeDays: 346,
        residualStdKg: 0.5,
        currentVelocityKgPerWk: 0,
        projected540dKg: w,
      },
      historyFitPoints: [],
      forecastPoints: [],
      milestones: [],
      resetTriggers: {
        current: {
          label: 'Current Status',
          thresholdKgPerWk: 0,
          triggerDate: dStr,
          daysFromNow: 0,
          estWeightKg: w,
          predictedRateKgPerWk: 0,
          action: 'Add at least 2 weigh-ins to unlock velocity & forecast analytics.',
        },
        early80: {
          label: 'Early Reset Window (< 0.80 kg/wk)',
          thresholdKgPerWk: 0.8,
          triggerDate: null,
          daysFromNow: null,
          estWeightKg: null,
          predictedRateKgPerWk: 0.8,
          action: 'Insufficient data',
        },
        plateau50: {
          label: 'Plateau Reset Window (< 0.50 kg/wk)',
          thresholdKgPerWk: 0.5,
          triggerDate: null,
          daysFromNow: null,
          estWeightKg: null,
          predictedRateKgPerWk: 0.5,
          action: 'Insufficient data',
        },
      },
    };
  }

  // 1. Deduplicate by day (keep latest entry per day)
  const dayMap = new Map<string, WeightRecord>();
  for (const r of sorted) {
    const ts = parseDateOnly(r.startTime);
    dayMap.set(toDateStr(ts), r);
  }
  const uniqueDays = Array.from(dayMap.entries())
    .map(([dateStr, r]) => ({ dateStr, ts: parseDateOnly(r.startTime), r }))
    .sort((a, b) => a.ts - b.ts);

  const firstTs = uniqueDays[0].ts;
  const lastTs = uniqueDays[uniqueDays.length - 1].ts;
  const totalDays = Math.max(1, Math.round((lastTs - firstTs) / MS_PER_DAY));
  const totalWeeks = totalDays / 7;
  const startWeightKg = uniqueDays[0].r.weight;
  const currentWeightKg = uniqueDays[uniqueDays.length - 1].r.weight;

  // Build dailyPoints with 14-day rolling average
  const dailyPoints: DailyPoint[] = uniqueDays.map((item, idx) => {
    const windowStart = item.ts - 13 * MS_PER_DAY;
    let sum = 0;
    let cnt = 0;
    for (let j = idx; j >= 0; j--) {
      if (uniqueDays[j].ts < windowStart) break;
      sum += uniqueDays[j].r.weight;
      cnt++;
    }
    const w = item.r.weight;
    const recH = item.r.height && item.r.height > 50 ? item.r.height : heightCm;
    const recH2 = (recH / 100) * (recH / 100);
    const bmi = item.r.bmi || w / recH2;
    const changeKg = w - startWeightKg;
    return {
      dateStr: item.dateStr,
      timestamp: item.ts,
      dayIndex: Math.round((item.ts - firstTs) / MS_PER_DAY),
      weightKg: w,
      bmi,
      cumulativeChangeKg: changeKg,
      cumulativeChangePct: startWeightKg > 0 ? (changeKg / startWeightKg) * 100 : 0,
      rolling14dKg: sum / Math.max(1, cnt),
      comment: item.r.comment?.trim() || undefined,
    };
  });

  // 2. Build continuous daily interpolated series for monthly/weekly/velocity calculations
  const interpDays: { day: number; ts: number; dateStr: string; weightKg: number }[] = [];
  let ptr = 0;
  for (let d = 0; d <= totalDays; d++) {
    while (ptr < dailyPoints.length - 2 && dailyPoints[ptr + 1].dayIndex < d) {
      ptr++;
    }
    const p0 = dailyPoints[ptr];
    const p1 = dailyPoints[Math.min(ptr + 1, dailyPoints.length - 1)];
    let w = p0.weightKg;
    if (p1.dayIndex > p0.dayIndex) {
      const frac = Math.max(0, Math.min(1, (d - p0.dayIndex) / (p1.dayIndex - p0.dayIndex)));
      w = p0.weightKg + (p1.weightKg - p0.weightKg) * frac;
    }
    const ts = firstTs + d * MS_PER_DAY;
    interpDays.push({ day: d, ts, dateStr: toDateStr(ts), weightKg: w });
  }

  // Monthly loss
  const monthBuckets = new Map<string, { firstW: number; lastW: number }>();
  for (const pt of interpDays) {
    const ym = pt.dateStr.slice(0, 7);
    const existing = monthBuckets.get(ym);
    if (!existing) {
      monthBuckets.set(ym, { firstW: pt.weightKg, lastW: pt.weightKg });
    } else {
      existing.lastW = pt.weightKg;
    }
  }
  const monthlyLoss: MonthlyLossPoint[] = Array.from(monthBuckets.entries()).map(([monthKey, val]) => ({
    monthKey,
    label: formatMonthLabel(monthKey),
    lossKg: val.firstW - val.lastW,
  }));
  const activeMonths = monthlyLoss.filter((m) => Math.abs(m.lossKg) > 0.01);
  const monthlyMeanKg =
    activeMonths.length > 0
      ? activeMonths.reduce((s, m) => s + m.lossKg, 0) / activeMonths.length
      : 0;

  // Trailing 4-week loss velocity (kg/week)
  const trailing4wVelocity: VelocityPoint[] = [];
  const velWindow = Math.min(28, Math.max(7, Math.floor(totalDays / 2)));
  for (let d = velWindow; d < interpDays.length; d++) {
    const rate = ((interpDays[d - velWindow].weightKg - interpDays[d].weightKg) / velWindow) * 7;
    trailing4wVelocity.push({
      dateStr: interpDays[d].dateStr,
      rateKgPerWeek: rate,
    });
  }

  // Weekly weight loss & 4-week moving average
  const weeklySnapshots: { dateStr: string; weightKg: number }[] = [];
  for (let d = 0; d < interpDays.length; d += 7) {
    weeklySnapshots.push({ dateStr: interpDays[d].dateStr, weightKg: interpDays[d].weightKg });
  }
  if (interpDays.length > 1 && (interpDays.length - 1) % 7 >= 3) {
    const last = interpDays[interpDays.length - 1];
    weeklySnapshots.push({ dateStr: last.dateStr, weightKg: last.weightKg });
  }
  const rawWeeklyLosses: { dateStr: string; lossKg: number }[] = [];
  for (let i = 1; i < weeklySnapshots.length; i++) {
    rawWeeklyLosses.push({
      dateStr: weeklySnapshots[i].dateStr,
      lossKg: weeklySnapshots[i - 1].weightKg - weeklySnapshots[i].weightKg,
    });
  }
  const weeklyLoss: WeeklyLossPoint[] = rawWeeklyLosses.map((item, idx) => {
    const start = Math.max(0, idx - 3);
    let sum = 0;
    for (let j = start; j <= idx; j++) sum += rawWeeklyLosses[j].lossKg;
    return {
      dateStr: item.dateStr,
      lossKg: item.lossKg,
      ma4Kg: sum / (idx - start + 1),
    };
  });
  const weeklyMeanKg =
    weeklyLoss.length > 0
      ? weeklyLoss.reduce((s, w) => s + w.lossKg, 0) / weeklyLoss.length
      : 0;

  // 3. Modeling & Out-of-Sample Backtest
  const xsAll = dailyPoints.map((p) => p.dayIndex);
  const ysAll = dailyPoints.map((p) => p.weightKg);
  const minPhysiologicalKg = Math.max(45, 20.0 * h2);

  // Determine backtest cutoff (30 days if span >= 50 days, else 20% of span)
  const backtestWindowDays = totalDays >= 50 ? 30 : Math.max(5, Math.floor(totalDays * 0.25));
  const cutoffDay = totalDays - backtestWindowDays;
  const trainPts = dailyPoints.filter((p) => p.dayIndex <= cutoffDay);
  const testPts = dailyPoints.filter((p) => p.dayIndex > cutoffDay);

  const backtest: BacktestRow[] = [];
  if (trainPts.length >= 3 && testPts.length >= 1) {
    const trX = trainPts.map((p) => p.dayIndex);
    const trY = trainPts.map((p) => p.weightKg);
    const teX = testPts.map((p) => p.dayIndex);
    const teY = testPts.map((p) => p.weightKg);

    const expTr = fitExpDecay(trX, trY, minPhysiologicalKg);
    const expPred = teX.map((t) => expTr.asymptoteKg + (expTr.w0Kg - expTr.asymptoteKg) * Math.exp(-expTr.k * t));
    const expErr = evalErrors(teY, expPred);

    const momCutoff = trX[trX.length - 1] - 60;
    const momIdx = trX.map((x, i) => (x >= momCutoff ? i : -1)).filter((i) => i >= 0);
    const momX = momIdx.length >= 2 ? momIdx.map((i) => trX[i]) : trX;
    const momY = momIdx.length >= 2 ? momIdx.map((i) => trY[i]) : trY;
    const momTr = fitLinear(momX, momY);
    const momPred = teX.map((t) => momTr.a + momTr.b * t);
    const momErr = evalErrors(teY, momPred);

    const polyTr = fitPoly2Ridge(trX, trY, Math.max(1, trX[trX.length - 1]), 0.05);
    const polyPred = teX.map((t) => polyTr(t));
    const polyErr = evalErrors(teY, polyPred);

    const linTr = fitLinear(trX, trY);
    const linPred = teX.map((t) => linTr.a + linTr.b * t);
    const linErr = evalErrors(teY, linPred);

    backtest.push(
      { model: 'Exponential Decay (Physiological)', maeKg: expErr.mae, rmseKg: expErr.rmse, finalDayErrorKg: expErr.finalErr },
      { model: 'Recent-Momentum Linear (Last 60d)', maeKg: momErr.mae, rmseKg: momErr.rmse, finalDayErrorKg: momErr.finalErr },
      { model: 'Polynomial Degree 2 (Ridge)', maeKg: polyErr.mae, rmseKg: polyErr.rmse, finalDayErrorKg: polyErr.finalErr },
      { model: 'Linear Regression (Full History)', maeKg: linErr.mae, rmseKg: linErr.rmse, finalDayErrorKg: linErr.finalErr }
    );
    backtest.sort((a, b) => a.maeKg - b.maeKg);
  }

  // 4. Refit on 100% of data for 1.5-Year Forecast (540 days)
  const expFull = fitExpDecay(xsAll, ysAll, minPhysiologicalKg);
  const fullLin = fitLinear(xsAll, ysAll);
  const mom60Pts = dailyPoints.filter((p) => p.dayIndex >= totalDays - 60);
  const mom60Lin =
    mom60Pts.length >= 2
      ? fitLinear(mom60Pts.map((p) => p.dayIndex), mom60Pts.map((p) => p.weightKg))
      : fullLin;

  const expAt = (t: number) =>
    expFull.asymptoteKg + (expFull.w0Kg - expFull.asymptoteKg) * Math.exp(-expFull.k * t);
  const expVelAt = (t: number) =>
    7 * expFull.k * (expAt(t) - expFull.asymptoteKg);

  const historyFitPoints = dailyPoints.map((p) => ({
    dateStr: p.dateStr,
    expKg: expAt(p.dayIndex),
  }));

  const goalTargetKg = convertWeight(goal.targetWeight, goal.unit, 'kg');
  const floorWeightKg = Math.max(45, Math.min(goalTargetKg - 5, 20.5 * h2));

  // Find reset trigger days (0.80 kg/wk and 0.50 kg/wk) within 0..forecastDays
  let reset80Day: number | null = null;
  let reset50Day: number | null = null;
  for (let d = 0; d <= forecastDays; d++) {
    const v = expVelAt(totalDays + d);
    if (reset80Day === null && v <= 0.8) reset80Day = d;
    if (reset50Day === null && v <= 0.5) reset50Day = d;
  }

  // Reset curve parameters: boost decay rate k by 1.35x and lower asymptote slightly toward healthy BMI
  const resetAsymptote = Math.max(45, Math.min(expFull.asymptoteKg - 4, 21.5 * h2));
  const resetK = expFull.k * 1.35;

  const reset80StartW = reset80Day !== null ? expAt(totalDays + reset80Day) : null;
  const reset50StartW = reset50Day !== null ? expAt(totalDays + reset50Day) : null;

  const stepDays = forecastDays > 730 ? 14 : 7;
  const forecastPoints: ForecastPoint[] = [];
  for (let d = 0; d <= forecastDays; d += stepDays) {
    const t = totalDays + d;
    const dateStr = toDateStr(lastTs + d * MS_PER_DAY);
    const expKg = expAt(t);
    const bandWidth = 1.96 * expFull.residualStdKg * Math.sqrt(1 + (d / 180) * 1.8);
    const momentum60Kg = Math.max(floorWeightKg, mom60Lin.a + mom60Lin.b * t);
    const fullLinearKg = Math.max(floorWeightKg, fullLin.a + fullLin.b * t);

    let reset80Kg: number | null = null;
    let reset80UpperKg: number | null = null;
    let reset80LowerKg: number | null = null;
    if (reset80Day !== null && reset80StartW !== null && d >= reset80Day) {
      const dt = d - reset80Day;
      reset80Kg = resetAsymptote + (reset80StartW - resetAsymptote) * Math.exp(-resetK * dt);
      const rBand = 1.96 * expFull.residualStdKg * Math.sqrt(1 + (dt / 180) * 1.6);
      reset80UpperKg = reset80Kg + rBand;
      reset80LowerKg = Math.max(40, reset80Kg - rBand);
    }

    let reset50Kg: number | null = null;
    let reset50UpperKg: number | null = null;
    let reset50LowerKg: number | null = null;
    if (reset50Day !== null && reset50StartW !== null && d >= reset50Day) {
      const dt = d - reset50Day;
      reset50Kg = resetAsymptote + (reset50StartW - resetAsymptote) * Math.exp(-resetK * dt);
      const rBand = 1.96 * expFull.residualStdKg * Math.sqrt(1 + (dt / 180) * 1.6);
      reset50UpperKg = reset50Kg + rBand;
      reset50LowerKg = Math.max(40, reset50Kg - rBand);
    }

    forecastPoints.push({
      dateStr,
      dayFromNow: d,
      expKg,
      expUpperKg: expKg + bandWidth,
      expLowerKg: Math.max(40, expKg - bandWidth),
      momentum60Kg,
      fullLinearKg,
      reset80Kg,
      reset80UpperKg,
      reset80LowerKg,
      reset50Kg,
      reset50UpperKg,
      reset50LowerKg,
      velocityKgPerWk: Math.max(0, expVelAt(t)),
    });
  }

  // 5. Dynamic Milestone ETAs
  const candidateTargets: { kg: number; label: string }[] = [];
  const bmi40Kg = 40 * h2;
  const bmi35Kg = 35 * h2;
  const bmi30Kg = 30 * h2;
  const bmi25Kg = 25 * h2;

  if (currentWeightKg > bmi40Kg + 1) candidateTargets.push({ kg: bmi40Kg, label: `BMI 40 — Class II Obesity` });
  if (currentWeightKg > bmi35Kg + 1) candidateTargets.push({ kg: bmi35Kg, label: `BMI 35 — Class I Obesity` });
  if (currentWeightKg > bmi30Kg + 1) candidateTargets.push({ kg: bmi30Kg, label: `BMI 30 — Overweight` });
  if (currentWeightKg > goalTargetKg + 0.5) candidateTargets.push({ kg: goalTargetKg, label: `Your Target Goal` });
  if (currentWeightKg > bmi25Kg + 1) candidateTargets.push({ kg: bmi25Kg, label: `BMI 25 — Normal` });

  // Add clean 5 kg or 10 kg intermediate steps below current weight
  const step = currentWeightKg > 110 ? 10 : 5;
  const firstStep = Math.floor((currentWeightKg - 1) / step) * step;
  for (let w = firstStep; w >= Math.max(bmi25Kg - 1, goalTargetKg - 2); w -= step) {
    if (!candidateTargets.some((c) => Math.abs(c.kg - w) < 1.5)) {
      candidateTargets.push({ kg: w, label: `${w.toFixed(0)} kg Milestone` });
    }
  }

  candidateTargets.sort((a, b) => b.kg - a.kg);
  const milestones: MilestoneETA[] = candidateTargets.slice(0, 6).map((m) => {
    let expDaysFromNow: number | null = null;
    let expEtaDate: string | null = null;
    if (expFull.w0Kg > expFull.asymptoteKg && m.kg > expFull.asymptoteKg) {
      const ratio = (m.kg - expFull.asymptoteKg) / (expFull.w0Kg - expFull.asymptoteKg);
      if (ratio > 0 && ratio < 1) {
        const tHit = -Math.log(ratio) / expFull.k;
        const delta = Math.round(tHit - totalDays);
        if (delta > 0 && delta <= 1500) {
          expDaysFromNow = delta;
          expEtaDate = toDateStr(lastTs + delta * MS_PER_DAY);
        }
      }
    }

    let momDaysFromNow: number | null = null;
    let momEtaDate: string | null = null;
    if (mom60Lin.b < -0.001) {
      const tHit = (m.kg - mom60Lin.a) / mom60Lin.b;
      const delta = Math.round(tHit - totalDays);
      if (delta > 0 && delta <= 1500) {
        momDaysFromNow = delta;
        momEtaDate = toDateStr(lastTs + delta * MS_PER_DAY);
      }
    }

    return {
      label: m.label,
      targetWeightKg: m.kg,
      targetBmi: m.kg / h2,
      expEtaDate,
      expDaysFromNow,
      momEtaDate,
      momDaysFromNow,
    };
  });

  const currentVel = Math.max(0, expVelAt(totalDays));
  const halfLifeDays = Math.log(2) / expFull.k;

  return {
    hasEnoughData: true,
    forecastMonths: safeMonths,
    forecastDays,
    startDate: dailyPoints[0].dateStr,
    endDate: dailyPoints[dailyPoints.length - 1].dateStr,
    totalDays,
    totalWeeks,
    heightCm,
    startWeightKg,
    currentWeightKg,
    startBmi: dailyPoints[0].bmi,
    currentBmi: dailyPoints[dailyPoints.length - 1].bmi,
    totalLostKg: startWeightKg - currentWeightKg,
    totalLostPct: startWeightKg > 0 ? ((startWeightKg - currentWeightKg) / startWeightKg) * 100 : 0,
    avgPaceKgPerWeek: totalWeeks > 0 ? (startWeightKg - currentWeightKg) / totalWeeks : 0,
    dailyPoints,
    bmiZones,
    monthlyLoss,
    monthlyMeanKg,
    trailing4wVelocity,
    weeklyLoss,
    weeklyMeanKg,
    backtestWindowDays,
    backtest,
    expParams: {
      asymptoteKg: expFull.asymptoteKg,
      w0Kg: expFull.w0Kg,
      k: expFull.k,
      halfLifeDays,
      residualStdKg: expFull.residualStdKg,
      currentVelocityKgPerWk: currentVel,
      projected540dKg: expAt(totalDays + forecastDays),
    },
    historyFitPoints,
    forecastPoints,
    milestones,
    resetTriggers: {
      current: {
        label: 'Current Status',
        thresholdKgPerWk: currentVel,
        triggerDate: dailyPoints[dailyPoints.length - 1].dateStr,
        daysFromNow: 0,
        estWeightKg: currentWeightKg,
        predictedRateKgPerWk: currentVel,
        action:
          currentVel >= 0.8
            ? 'Hold current routine — loss velocity is strong (> 0.80 kg/wk).'
            : currentVel >= 0.5
            ? 'Moderate pace — consider proactive adjustment if momentum slows.'
            : 'Plateau zone (< 0.50 kg/wk) — good window to adjust plan or calories.',
      },
      early80: {
        label: 'Early Reset Window (< 0.80 kg/wk)',
        thresholdKgPerWk: 0.8,
        triggerDate: reset80Day !== null ? toDateStr(lastTs + reset80Day * MS_PER_DAY) : null,
        daysFromNow: reset80Day,
        estWeightKg: reset80StartW,
        predictedRateKgPerWk: 0.8,
        action: 'Proactive option: adjust routine/protocol early to maintain high momentum.',
      },
      plateau50: {
        label: 'Plateau Reset Window (< 0.50 kg/wk)',
        thresholdKgPerWk: 0.5,
        triggerDate: reset50Day !== null ? toDateStr(lastTs + reset50Day * MS_PER_DAY) : null,
        daysFromNow: reset50Day,
        estWeightKg: reset50StartW,
        predictedRateKgPerWk: 0.5,
        action: 'Conservative option: reset decay once weekly velocity enters plateau zone.',
      },
    },
  };
}

export function formatWeightValue(valKg: number, unit: UnitSystem, decimals = 1): string {
  return convertWeight(valKg, 'kg', unit).toFixed(decimals);
}

export function formatRateValue(kgPerPeriod: number, unit: UnitSystem, decimals = 2): string {
  const mult = unit === 'lbs' ? 2.20462 : 1;
  return (kgPerPeriod * mult).toFixed(decimals);
}
