import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  Plugin,
} from 'chart.js';
import { Line, Chart } from 'react-chartjs-2';
import {
  TrendingDown,
  Activity,
  Gauge,
  Calendar,
  Sparkles,
  Target,
  BarChart3,
  AlertCircle,
  Compass,
  Syringe,
  Dumbbell,
  Sliders,
} from 'lucide-react';
import {
  Glp1Medication,
  GoalTarget,
  MEDICATION_DOSE_STEPS,
  MedicationProfile,
  UnitSystem,
  WeightRecord,
} from '../types/health';
import { convertWeight } from '../utils/storage';
import {
  computeReportAnalytics,
  formatRateValue,
  formatWeightValue,
} from '../utils/forecastAnalytics';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ShadedBand {
  min: number;
  max: number;
  color: string;
  label?: string;
}

function createShadedZonesPlugin(bands: ShadedBand[]): Plugin {
  return {
    id: 'shadedZones',
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      const yScale = scales.y;
      if (!chartArea || !yScale) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
      ctx.clip();

      for (const band of bands) {
        const yTop = yScale.getPixelForValue(Math.min(band.max, yScale.max));
        const yBottom = yScale.getPixelForValue(Math.max(band.min, yScale.min));
        if (yBottom <= chartArea.top || yTop >= chartArea.bottom) continue;

        const rectTop = Math.max(chartArea.top, yTop);
        const rectHeight = Math.min(chartArea.bottom, yBottom) - rectTop;
        if (rectHeight <= 1) continue;

        ctx.fillStyle = band.color;
        ctx.fillRect(chartArea.left, rectTop, chartArea.width, rectHeight);

        const isLight = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light';
        ctx.strokeStyle = isLight ? 'rgba(41, 74, 61, 0.14)' : 'rgba(226, 232, 240, 0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartArea.left, rectTop);
        ctx.lineTo(chartArea.right, rectTop);
        ctx.stroke();

        if (band.label && rectHeight >= 18) {
          ctx.fillStyle = isLight ? 'rgba(41, 74, 61, 0.85)' : 'rgba(226, 232, 240, 0.82)';
          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillText(band.label, chartArea.right - 8, rectTop + 4);
        }
      }
      ctx.restore();
    },
  };
}

interface ForecastAnalyticsReportProps {
  records: WeightRecord[];
  goal: GoalTarget;
  unit: UnitSystem;
  defaultHeightCm: number;
  medicationProfile: MedicationProfile;
  onUpdateMedicationProfile: (profile: MedicationProfile) => void;
  activeView: 'trend' | 'velocity' | 'forecast' | 'dose' | 'muscle';
}

const commonTooltip = {
  backgroundColor: 'rgba(15, 23, 42, 0.96)',
  titleColor: '#ffffff',
  bodyColor: '#e2e8f0',
  borderColor: 'rgba(255, 255, 255, 0.14)',
  borderWidth: 1,
  padding: 12,
  cornerRadius: 12,
};

export const ForecastAnalyticsReport: React.FC<ForecastAnalyticsReportProps> = ({
  records,
  goal,
  unit,
  defaultHeightCm,
  medicationProfile,
  onUpdateMedicationProfile,
  activeView,
}) => {
  // Dynamic Forecast Horizon (6-month increments + custom XX months)
  const [forecastMonths, setForecastMonths] = useState<number>(18);
  const [customMonthsInput, setCustomMonthsInput] = useState<string>('18');

  const analytics = useMemo(
    () => computeReportAnalytics(records, goal, defaultHeightCm, forecastMonths),
    [records, goal, defaultHeightCm, forecastMonths]
  );

  const handleSelectPresetMonths = (m: number) => {
    setForecastMonths(m);
    setCustomMonthsInput(String(m));
  };

  const handleCustomMonthsChange = (raw: string) => {
    const cleaned = raw.replace(/\D/g, '').slice(0, 2);
    setCustomMonthsInput(cleaned);
    const num = parseInt(cleaned, 10);
    if (!isNaN(num) && num >= 1 && num <= 60) {
      setForecastMonths(num);
    }
  };

  // What-If Simulator State
  const [simPaceKgWk, setSimPaceKgWk] = useState<number>(0.9);
  const [simBoostDay, setSimBoostDay] = useState<number>(45);

  const mult = unit === 'lbs' ? 2.20462 : 1;
  const toUnit = (kg: number) => convertWeight(kg, 'kg', unit);

  // GLP-1 Medication Step-Up Calculation
  const medInfo = useMemo(() => {
    const med = medicationProfile.medication;
    if (med === 'none') {
      return {
        isActive: false,
        medName: 'No GLP-1 Medication Selected',
        currentMg: 0,
        nextMg: null as number | null,
        isMaxDose: false,
        weeksOnDose: 0,
        eligibleForUpgrade: false,
        daysUntil4WeekEligible: 0,
      };
    }
    const steps = MEDICATION_DOSE_STEPS[med];
    const currentIdx = steps.findIndex((s) => Math.abs(s - medicationProfile.currentDoseMg) < 0.01);
    const nextMg = currentIdx >= 0 && currentIdx < steps.length - 1 ? steps[currentIdx + 1] : null;
    const startTs = new Date(medicationProfile.doseStartDate || new Date().toISOString().slice(0, 10)).getTime();
    const daysOnDose = Math.max(0, Math.floor((Date.now() - startTs) / (24 * 60 * 60 * 1000)));
    const weeksOnDose = Math.floor(daysOnDose / 7);
    const daysUntil4WeekEligible = Math.max(0, 28 - daysOnDose);
    return {
      isActive: true,
      medName: med === 'mounjaro' ? 'Mounjaro (Tirzepatide)' : 'Ozempic (Semaglutide)',
      currentMg: medicationProfile.currentDoseMg,
      nextMg,
      isMaxDose: nextMg === null,
      weeksOnDose,
      eligibleForUpgrade: daysOnDose >= 28 && nextMg !== null,
      daysUntil4WeekEligible,
    };
  }, [medicationProfile]);

  // Muscle Mass Preservation Calculation (#3)
  const muscleStats = useMemo(() => {
    const compRecs = [...records]
      .filter((r) => (r.bodyFat !== undefined && r.bodyFat > 0) || (r.fatFreeMass !== undefined && r.fatFreeMass > 0))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    if (compRecs.length < 2) return null;

    const extract = (r: WeightRecord) => {
      const fatKg = r.bodyFatMass ?? (r.bodyFat ? (r.weight * r.bodyFat) / 100 : 0);
      const leanKg = r.fatFreeMass ?? (r.weight - fatKg);
      return { date: r.startTime.split(/[T ]/)[0], fatKg, leanKg, weightKg: r.weight };
    };

    const points = compRecs.map(extract);
    const first = points[0];
    const last = points[points.length - 1];
    const totalWeightLostKg = first.weightKg - last.weightKg;
    const fatLostKg = first.fatKg - last.fatKg;
    const leanLostKg = first.leanKg - last.leanKg;
    const leanLossSharePct = totalWeightLostKg > 0.2 ? Math.max(0, (leanLostKg / totalWeightLostKg) * 100) : 0;

    return { points, first, last, totalWeightLostKg, fatLostKg, leanLostKg, leanLossSharePct };
  }, [records]);

  // All hooks MUST run unconditionally before any early return
  const bmiZonePlugin = useMemo(() => {
    const bands: ShadedBand[] = analytics.bmiZones.map((z) => ({
      min: convertWeight(z.minKg, 'kg', unit),
      max: convertWeight(z.maxKg, 'kg', unit),
      color: z.color,
      label: z.label,
    }));
    return createShadedZonesPlugin(bands);
  }, [analytics.bmiZones, unit]);

  const velocityZonePlugin = useMemo(() => {
    const m = unit === 'lbs' ? 2.20462 : 1;
    const bands: ShadedBand[] = [
      {
        min: 0.5 * m,
        max: 1.0 * m,
        color: 'rgba(245, 158, 11, 0.14)',
        label: `Healthy Pace (${(0.5 * m).toFixed(1)}–${(1.0 * m).toFixed(1)} ${unit}/wk)`,
      },
    ];
    return createShadedZonesPlugin(bands);
  }, [unit]);

  if (!analytics.hasEnoughData) {
    return (
      <div className="glass-card" style={{ padding: '36px 24px', textAlign: 'center', marginBottom: '24px' }}>
        <Compass size={36} color="#06b6d4" style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
          Forecast &amp; Velocity Analytics Need More Data
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '520px', margin: '0 auto' }}>
          Add at least 2 weigh-in logs across different days to unlock 14-day rolling averages, BMI zones, monthly/weekly velocity charts, 30-day model backtesting, and the 1.5-year physiological forecast.
        </p>
      </div>
    );
  }

  // ---- CHART 1: Weight Loss Trajectory, 14-Day Avg, Milestones & BMI Zones ----
  const c1Labels = analytics.dailyPoints.map((p) => p.dateStr);
  const c1Weights = analytics.dailyPoints.map((p) => toUnit(p.weightKg));
  const c1Rolling = analytics.dailyPoints.map((p) => toUnit(p.rolling14dKg));
  const c1Milestones = analytics.dailyPoints.map((p) => (p.comment ? toUnit(p.weightKg) : null));

  const chart1Data = {
    labels: c1Labels,
    datasets: [
      {
        label: `Daily Weight (${unit})`,
        data: c1Weights,
        borderColor: 'rgba(14, 165, 233, 0.35)',
        backgroundColor: '#0ea5e9',
        showLine: false,
        pointRadius: 4.5,
        pointHoverRadius: 7,
        pointBorderColor: '#090d16',
        pointBorderWidth: 1.5,
      },
      {
        label: `14-Day Rolling Avg (${unit})`,
        data: c1Rolling,
        borderColor: '#3b82f6',
        backgroundColor: 'transparent',
        borderWidth: 3,
        tension: 0.35,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
      {
        label: 'Logged Milestones / Notes',
        data: c1Milestones,
        borderColor: '#f59e0b',
        backgroundColor: '#f59e0b',
        showLine: false,
        pointStyle: 'rectRot' as const,
        pointRadius: 7,
        pointHoverRadius: 9,
        pointBorderColor: '#0f172a',
        pointBorderWidth: 1.5,
      },
    ],
  };

  const chart1Options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { color: '#9ca3af', usePointStyle: true, padding: 14, font: { family: 'Outfit', size: 12 } },
      },
      tooltip: {
        ...commonTooltip,
        callbacks: {
          afterBody: (items) => {
            const idx = items[0]?.dataIndex;
            if (idx === undefined) return [];
            const pt = analytics.dailyPoints[idx];
            if (!pt) return [];
            const lines = [
              `BMI: ${pt.bmi.toFixed(1)}`,
              `Cumulative: ${pt.cumulativeChangeKg >= 0 ? '+' : ''}${(pt.cumulativeChangeKg * mult).toFixed(1)} ${unit} (${pt.cumulativeChangePct >= 0 ? '+' : ''}${pt.cumulativeChangePct.toFixed(1)}%)`,
            ];
            if (pt.comment) lines.push(`Note: ${pt.comment}`);
            return lines;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#6b7280', maxTicksLimit: 10, font: { size: 11 } },
      },
      y: {
        title: { display: true, text: `Weight (${unit})`, color: '#94a3b8', font: { size: 12, weight: 'bold' } },
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#94a3b8', font: { size: 11 } },
      },
    },
  };

  // ---- CHART 2A: Monthly Weight Lost (Bar + Mean Line) ----
  const monthlyMeanUnit = analytics.monthlyMeanKg * mult;
  const chart2AData = {
    labels: analytics.monthlyLoss.map((m) => m.label),
    datasets: [
      {
        type: 'bar' as const,
        label: `Monthly Loss (${unit})`,
        data: analytics.monthlyLoss.map((m) => Number((m.lossKg * mult).toFixed(2))),
        backgroundColor: analytics.monthlyLoss.map((m) =>
          m.lossKg >= analytics.monthlyMeanKg
            ? 'rgba(16, 185, 129, 0.85)'
            : m.lossKg >= 0
            ? 'rgba(14, 165, 233, 0.72)'
            : 'rgba(244, 63, 94, 0.75)'
        ),
        borderRadius: 6,
      },
      {
        type: 'line' as const,
        label: `Monthly Mean (${monthlyMeanUnit.toFixed(1)} ${unit}/mo)`,
        data: analytics.monthlyLoss.map(() => Number(monthlyMeanUnit.toFixed(2))),
        borderColor: '#f59e0b',
        borderDash: [6, 5],
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  // ---- CHART 2B: Trailing 4-Week Velocity (Area + Overall Avg + Healthy Zone) ----
  const overallPaceUnit = analytics.avgPaceKgPerWeek * mult;

  const chart2BData = {
    labels: analytics.trailing4wVelocity.map((v) => v.dateStr),
    datasets: [
      {
        label: `4-Week Loss Rate (${unit}/wk)`,
        data: analytics.trailing4wVelocity.map((v) => Number((v.rateKgPerWeek * mult).toFixed(2))),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.18)',
        fill: true,
        tension: 0.3,
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
      {
        label: `Overall Avg (${overallPaceUnit.toFixed(2)} ${unit}/wk)`,
        data: analytics.trailing4wVelocity.map(() => Number(overallPaceUnit.toFixed(2))),
        borderColor: '#6F8C7E',
        borderDash: [5, 5],
        borderWidth: 1.8,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  // ---- CHART 3: Weekly Weight Loss & 4-Week Moving Average ----
  const weeklyMeanUnit = analytics.weeklyMeanKg * mult;
  const chart3Data = {
    labels: analytics.weeklyLoss.map((w) => w.dateStr),
    datasets: [
      {
        label: `Weekly Loss (${unit})`,
        data: analytics.weeklyLoss.map((w) => Number((w.lossKg * mult).toFixed(2))),
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.15)',
        fill: true,
        tension: 0.25,
        borderWidth: 2,
        pointRadius: 3.5,
        pointBackgroundColor: '#3b82f6',
      },
      {
        label: `4-Week Moving Avg (${unit})`,
        data: analytics.weeklyLoss.map((w) => Number((w.ma4Kg * mult).toFixed(2))),
        borderColor: '#f59e0b',
        backgroundColor: 'transparent',
        borderWidth: 3,
        tension: 0.35,
        pointRadius: 0,
      },
      {
        label: `Weekly Mean (${weeklyMeanUnit.toFixed(2)} ${unit}/wk)`,
        data: analytics.weeklyLoss.map(() => Number(weeklyMeanUnit.toFixed(2))),
        borderColor: 'rgba(148, 163, 184, 0.75)',
        borderDash: [6, 4],
        borderWidth: 1.5,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  // ---- CHART 4: 1.5-Year Multi-Model Weight Forecast ----
  // Combine history dates + forecast dates (skip forecast index 0 duplicate)
  const histDates = analytics.dailyPoints.map((p) => p.dateStr);
  const futurePts = analytics.forecastPoints.slice(1);
  const c4Labels = [...histDates, ...futurePts.map((p) => p.dateStr)];
  const hLen = histDates.length;
  const fLen = futurePts.length;

  const padFuture = (arr: (number | null)[]) => [...arr, ...new Array(fLen).fill(null)];
  const padHist = (arr: (number | null)[], connectVal?: number) => [
    ...new Array(Math.max(0, hLen - 1)).fill(null),
    connectVal !== undefined ? connectVal : null,
    ...arr,
  ];

  const lastExpFitUnit = toUnit(analytics.historyFitPoints[analytics.historyFitPoints.length - 1].expKg);
  const lastActualUnit = toUnit(analytics.currentWeightKg);

  const chart4Data = {
    labels: c4Labels,
    datasets: [
      {
        label: `Historical Weigh-ins (${unit})`,
        data: padFuture(analytics.dailyPoints.map((p) => toUnit(p.weightKg))),
        borderColor: '#0ea5e9',
        backgroundColor: '#0ea5e9',
        showLine: false,
        pointRadius: 3.5,
      },
      {
        label: 'Exponential Fit (History)',
        data: padFuture(analytics.historyFitPoints.map((p) => toUnit(p.expKg))),
        borderColor: '#2563eb',
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: 'Hold 95% Upper Band',
        data: padHist(futurePts.map((p) => toUnit(p.expUpperKg)), lastExpFitUnit),
        borderColor: 'rgba(16, 185, 129, 0.25)',
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        borderWidth: 1,
        pointRadius: 0,
        fill: '+1',
        tension: 0.3,
      },
      {
        label: 'Hold 95% Lower Band',
        data: padHist(futurePts.map((p) => toUnit(p.expLowerKg)), lastExpFitUnit),
        borderColor: 'rgba(16, 185, 129, 0.25)',
        backgroundColor: 'transparent',
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        tension: 0.3,
      },
      {
        label: 'Forecast: Hold (Exp. Decay)',
        data: padHist(futurePts.map((p) => toUnit(p.expKg)), lastExpFitUnit),
        borderColor: '#10b981',
        borderWidth: 3,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: '60d Momentum (Floored)',
        data: padHist(futurePts.map((p) => toUnit(p.momentum60Kg)), lastActualUnit),
        borderColor: '#f59e0b',
        borderDash: [6, 4],
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.2,
      },
      {
        label: 'Full Linear (Floored)',
        data: padHist(futurePts.map((p) => toUnit(p.fullLinearKg)), lastActualUnit),
        borderColor: '#94a3b8',
        borderDash: [3, 4],
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.2,
      },
      {
        label: 'Early Reset (0.80 kg/wk)',
        data: padHist(futurePts.map((p) => (p.reset80Kg !== null ? toUnit(p.reset80Kg) : null))),
        borderColor: '#06b6d4',
        borderDash: [8, 3],
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: 'Plateau Reset (0.50 kg/wk)',
        data: padHist(futurePts.map((p) => (p.reset50Kg !== null ? toUnit(p.reset50Kg) : null))),
        borderColor: '#a855f7',
        borderDash: [8, 3],
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
    ],
  };

  // ---- CHART 5A: Predicted Weekly Loss Velocity Decay ----
  const c5Labels = analytics.forecastPoints.map((p) => p.dateStr);
  const trigger80Unit = Number((0.8 * mult).toFixed(2));
  const trigger50Unit = Number((0.5 * mult).toFixed(2));

  const chart5AData = {
    labels: c5Labels,
    datasets: [
      {
        label: `Predicted Velocity (${unit}/wk)`,
        data: analytics.forecastPoints.map((p) => Number((p.velocityKgPerWk * mult).toFixed(2))),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.16)',
        fill: true,
        borderWidth: 2.8,
        tension: 0.3,
        pointRadius: 0,
      },
      {
        label: `Early Reset Trigger (${trigger80Unit} ${unit}/wk)`,
        data: c5Labels.map(() => trigger80Unit),
        borderColor: '#06b6d4',
        borderDash: [6, 4],
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
      },
      {
        label: `Plateau Reset Trigger (${trigger50Unit} ${unit}/wk)`,
        data: c5Labels.map(() => trigger50Unit),
        borderColor: '#a855f7',
        borderDash: [6, 4],
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  // ---- CHART 5B: Simulated Decay Reset Comparison ----
  const bmi25Unit = toUnit(25 * (analytics.heightCm / 100) * (analytics.heightCm / 100));
  const holdLabel = medInfo.isActive
    ? `Hold ${medInfo.currentMg} mg ${medicationProfile.medication === 'mounjaro' ? 'Mounjaro' : 'Ozempic'}`
    : 'Hold (Current Decay)';
  const upgradePrefix = medInfo.isActive && medInfo.nextMg
    ? `Upgrade → ${medInfo.nextMg} mg`
    : 'Reset';

  const chart5BData = {
    labels: c5Labels,
    datasets: [
      {
        label: holdLabel,
        data: analytics.forecastPoints.map((p) => toUnit(p.expKg)),
        borderColor: '#10b981',
        borderWidth: 2.8,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: `${upgradePrefix} (at 0.80 kg/wk)`,
        data: analytics.forecastPoints.map((p) => (p.reset80Kg !== null ? toUnit(p.reset80Kg) : null)),
        borderColor: '#06b6d4',
        borderDash: [6, 3],
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: `${upgradePrefix} (at 0.50 kg/wk)`,
        data: analytics.forecastPoints.map((p) => (p.reset50Kg !== null ? toUnit(p.reset50Kg) : null)),
        borderColor: '#a855f7',
        borderDash: [6, 3],
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: `BMI 25 Normal (${bmi25Unit.toFixed(1)} ${unit})`,
        data: c5Labels.map(() => Number(bmi25Unit.toFixed(1))),
        borderColor: 'rgba(245, 158, 11, 0.7)',
        borderDash: [4, 4],
        borderWidth: 1.8,
        pointRadius: 0,
      },
    ],
  };

  // ---- WHAT-IF SIMULATOR DATA (#7) ----
  const goalTargetKg = convertWeight(goal.targetWeight, goal.unit, 'kg');
  const floorKg = Math.max(45, Math.min(goalTargetKg - 3, 20.5 * (analytics.heightCm / 100) ** 2));
  const whatIfData = {
    labels: c5Labels,
    datasets: [
      {
        label: 'Current Exp. Decay Trajectory',
        data: analytics.forecastPoints.map((p) => toUnit(p.expKg)),
        borderColor: '#94a3b8',
        borderDash: [4, 4],
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: `Custom Constant Pace (${(simPaceKgWk * mult).toFixed(2)} ${unit}/wk)`,
        data: analytics.forecastPoints.map((p) => {
          const w = Math.max(floorKg, analytics.currentWeightKg - (simPaceKgWk / 7) * p.dayFromNow);
          return toUnit(w);
        }),
        borderColor: '#10b981',
        borderWidth: 2.8,
        pointRadius: 0,
        tension: 0.2,
      },
      {
        label: `Boost / Upgrade at Day +${simBoostDay}`,
        data: analytics.forecastPoints.map((p) => {
          if (p.dayFromNow < simBoostDay) return toUnit(p.expKg);
          const baseAtBoost = analytics.forecastPoints.find((fp) => fp.dayFromNow >= simBoostDay)?.expKg ?? analytics.currentWeightKg;
          const dt = p.dayFromNow - simBoostDay;
          const boostedA = Math.max(45, analytics.expParams.asymptoteKg - 5);
          const boostedK = analytics.expParams.k * 1.4;
          const w = boostedA + (baseAtBoost - boostedA) * Math.exp(-boostedK * dt);
          return toUnit(Math.max(floorKg, w));
        }),
        borderColor: '#06b6d4',
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: `Your Goal (${toUnit(goalTargetKg).toFixed(1)} ${unit})`,
        data: c5Labels.map(() => Number(toUnit(goalTargetKg).toFixed(1))),
        borderColor: '#f59e0b',
        borderDash: [6, 4],
        borderWidth: 1.8,
        pointRadius: 0,
      },
    ],
  };

  const simDaysToGoal =
    analytics.currentWeightKg > goalTargetKg && simPaceKgWk > 0
      ? Math.round(((analytics.currentWeightKg - goalTargetKg) / simPaceKgWk) * 7)
      : 0;
  const simGoalDate = simDaysToGoal > 0
    ? new Date(Date.now() + simDaysToGoal * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    : 'Reached!';

  const makeLineOptions = (yTitle: string): ChartOptions<'line'> => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { color: '#6F8C7E', usePointStyle: true, padding: 12, font: { family: 'Outfit', size: 11 } },
      },
      tooltip: commonTooltip,
    },
    scales: {
      x: {
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#6b7280', maxTicksLimit: 9, font: { size: 11 } },
      },
      y: {
        title: { display: true, text: yTitle, color: '#94a3b8', font: { size: 11, weight: 'bold' } },
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#94a3b8', font: { size: 11 } },
      },
    },
  });

  const barOptions: ChartOptions<'bar' | 'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { color: '#6F8C7E', usePointStyle: true, padding: 12, font: { family: 'Outfit', size: 11 } },
      },
      tooltip: commonTooltip,
    },
    scales: {
      x: {
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#94a3b8', font: { size: 11 } },
      },
      y: {
        title: { display: true, text: `Weight Lost (${unit})`, color: '#94a3b8', font: { size: 11, weight: 'bold' } },
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#94a3b8', font: { size: 11 } },
      },
    },
  };

  const resetRows = [
    analytics.resetTriggers.current,
    analytics.resetTriggers.early80,
    analytics.resetTriggers.plateau50,
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
      {activeView === 'trend' && (
      <>
      {/* Report Summary Banner & KPI Strip */}
      <div className="glass-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={19} color="var(--accent-emerald)" /> Trajectory &amp; Velocity Summary
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px' }}>
              Height: {analytics.heightCm} cm • Half-life: ~{Math.round(analytics.expParams.halfLifeDays)}d • Asymptote: {formatWeightValue(analytics.expParams.asymptoteKg, unit)} {unit}
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
          <div className="neu-inset-sm kpi-tile">
            <div className="kpi-tile-label">Starting Weight</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {formatWeightValue(analytics.startWeightKg, unit)} {unit}
            </div>
            <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>BMI {analytics.startBmi.toFixed(1)}</div>
          </div>

          <div className="neu-inset-sm kpi-tile">
            <div className="kpi-tile-label">Current Weight</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {formatWeightValue(analytics.currentWeightKg, unit)} {unit}
            </div>
            <div className="kpi-tile-sub" style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
              BMI {analytics.currentBmi.toFixed(1)} ({(analytics.currentBmi - analytics.startBmi).toFixed(1)} pts)
            </div>
          </div>

          <div className="neu-inset-sm kpi-tile">
            <div className="kpi-tile-label">Total Weight Lost</div>
            <div className="kpi-tile-value" style={{ color: analytics.totalLostKg >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
              {analytics.totalLostKg >= 0 ? '-' : '+'}{formatWeightValue(Math.abs(analytics.totalLostKg), unit)} {unit}
            </div>
            <div className="kpi-tile-sub" style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
              {analytics.totalLostPct >= 0 ? '-' : '+'}{Math.abs(analytics.totalLostPct).toFixed(1)}% body weight
            </div>
          </div>

          <div className="neu-inset-sm kpi-tile">
            <div className="kpi-tile-label">Average Pace</div>
            <div className="kpi-tile-value" style={{ color: 'var(--accent-cyan)' }}>
              {formatRateValue(analytics.avgPaceKgPerWeek, unit)} {unit}/wk
            </div>
            <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
              {unit === 'kg'
                ? `${(analytics.avgPaceKgPerWeek * 2.20462).toFixed(2)} lb/wk`
                : `${analytics.avgPaceKgPerWeek.toFixed(2)} kg/wk`}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: Trajectory + 14-Day Rolling Avg + BMI Zones + Milestones */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(14, 165, 233, 0.15)', color: '#0ea5e9' }}>
            <TrendingDown size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Weight Loss Trajectory, 14-Day Rolling Average &amp; BMI Zones
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Daily weigh-ins, 14-day smoothed trend, logged milestone diamonds, and shaded BMI classification bands
            </p>
          </div>
        </div>
        <div style={{ height: '380px', width: '100%' }}>
          <Line key={`c1-${unit}-${analytics.heightCm}`} data={chart1Data} options={chart1Options} plugins={[bmiZonePlugin]} />
        </div>
      </div>

      </>
      )}

      {activeView === 'velocity' && (
      <>
      {/* SECTION 1B: Monthly Weight Lost & Trailing 4-Week Velocity (2-Panel) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-main)' }}>Estimated Monthly Weight Lost</h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Green bars exceed monthly mean ({monthlyMeanUnit.toFixed(1)} {unit}/mo)</p>
            </div>
          </div>
          <div style={{ height: '300px', width: '100%' }}>
            <Chart type="bar" data={chart2AData} options={barOptions} />
          </div>
        </div>

        <div className="glass-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <Gauge size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-main)' }}>Weight Loss Velocity (Trailing 4-Week Rate)</h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Rolling pace vs. overall average &amp; healthy pace band</p>
            </div>
          </div>
          <div style={{ height: '300px', width: '100%' }}>
            {analytics.trailing4wVelocity.length > 0 ? (
              <Line
                key={`c2b-${unit}`}
                data={chart2BData}
                options={makeLineOptions(`Loss Rate (${unit}/week)`)}
                plugins={[velocityZonePlugin]}
              />
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Needs at least 2 weeks of data.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 1C: Weekly Weight Loss & 4-Week Moving Average */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
            <Activity size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Weekly Weight Loss &amp; 4-Week Moving Average
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Week-by-week {unit} lost with 4-week rolling trendline and overall weekly mean ({weeklyMeanUnit.toFixed(2)} {unit}/wk)
            </p>
          </div>
        </div>
        <div style={{ height: '310px', width: '100%' }}>
          {analytics.weeklyLoss.length > 0 ? (
            <Line data={chart3Data} options={makeLineOptions(`Weekly Loss (${unit})`)} />
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              Needs at least 1 full week of data.
            </div>
          )}
        </div>
      </div>

      </>
      )}

      {activeView === 'forecast' && (
      <>
      {/* SECTION 2: Modeling & Out-of-Sample Backtest Table */}
      {analytics.backtest.length > 0 && (
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
            Modeling &amp; {analytics.backtestWindowDays}-Day Out-of-Sample Backtest
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Four candidate models trained on history prior to the final {analytics.backtestWindowDays} days and evaluated strictly out-of-sample (sorted by lowest MAE):
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Model</th>
                  <th style={{ padding: '10px 12px' }}>Test MAE</th>
                  <th style={{ padding: '10px 12px' }}>Test RMSE</th>
                  <th style={{ padding: '10px 12px' }}>Final-Day Error</th>
                </tr>
              </thead>
              <tbody>
                {analytics.backtest.map((row, idx) => (
                  <tr key={row.model} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '10px 12px', color: idx === 0 ? 'var(--accent)' : 'var(--text-main)', fontWeight: idx === 0 ? 700 : 500 }}>
                      {row.model} {idx === 0 && <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: '6px', background: 'rgba(16,185,129,0.18)', marginLeft: '6px' }}>Best Fit</span>}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-main)' }}>{(row.maeKg * mult).toFixed(2)} {unit}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-main)' }}>{(row.rmseKg * mult).toFixed(2)} {unit}</td>
                    <td style={{ padding: '10px 12px', color: row.finalDayErrorKg > 0 ? '#f59e0b' : '#06b6d4' }}>
                      {row.finalDayErrorKg >= 0 ? '+' : ''}{(row.finalDayErrorKg * mult).toFixed(2)} {unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: Dynamic Multi-Model Weight Forecast + Milestone ETA Table */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent)' }}>
              <Calendar size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Interactive {analytics.forecastMonths}-Month Weight Forecast
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Exponential Decay (asymptote {formatWeightValue(analytics.expParams.asymptoteKg, unit)} {unit}, half-life ~{Math.round(analytics.expParams.halfLifeDays)}d) projects{' '}
                <strong style={{ color: 'var(--accent)' }}>{formatWeightValue(analytics.expParams.projected540dKg, unit)} {unit}</strong> in {analytics.forecastMonths} months.
              </p>
            </div>
          </div>

          {/* 6-Month Increment Presets + Custom XX Months Input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="pill-selector">
              {[6, 12, 18, 24, 30, 36].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`pill-btn ${forecastMonths === m ? 'active' : ''}`}
                  onClick={() => handleSelectPresetMonths(m)}
                  style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                >
                  {m}M
                </button>
              ))}
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="number"
                min={1}
                max={60}
                className="form-input"
                value={customMonthsInput}
                onChange={(e) => handleCustomMonthsChange(e.target.value)}
                aria-label="Custom forecast months"
                placeholder="XX"
                style={{ width: '68px', height: '36px', textAlign: 'center', padding: '6px 8px', fontWeight: 700 }}
              />
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>months</span>
            </div>
          </div>
        </div>

        <div style={{ height: '420px', width: '100%', marginTop: '14px' }}>
          <Line data={chart4Data} options={makeLineOptions(`Weight (${unit})`)} />
        </div>

        {/* Estimated Milestone Dates */}
        {analytics.milestones.length > 0 && (
          <div style={{ marginTop: '24px' }}>
            <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Target size={16} color="#06b6d4" /> Estimated Milestone Dates
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '9px 12px' }}>Target Milestone</th>
                    <th style={{ padding: '9px 12px' }}>Weight</th>
                    <th style={{ padding: '9px 12px' }}>Target BMI</th>
                    <th style={{ padding: '9px 12px' }}>Exponential Decay ETA</th>
                    <th style={{ padding: '9px 12px' }}>Recent 60d Momentum ETA</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.milestones.map((m) => (
                    <tr key={m.label} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <td style={{ padding: '9px 12px', fontWeight: 600, color: 'var(--text-main)' }}>{m.label}</td>
                      <td style={{ padding: '9px 12px', color: 'var(--text-main)' }}>{formatWeightValue(m.targetWeightKg, unit)} {unit}</td>
                      <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{m.targetBmi.toFixed(1)}</td>
                      <td style={{ padding: '9px 12px', color: '#10b981' }}>
                        {m.expEtaDate ? `${m.expEtaDate} (${m.expDaysFromNow}d)` : 'Beyond asymptote'}
                      </td>
                      <td style={{ padding: '9px 12px', color: '#f59e0b' }}>
                        {m.momEtaDate ? `${m.momEtaDate} (${m.momDaysFromNow}d)` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 6: Interactive What-If Forecast Simulator (#7) */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
            <Sliders size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Interactive &ldquo;What-If&rdquo; Goal &amp; Pace Simulator
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Drag the sliders to test a custom weekly pace or dose-upgrade date and preview updated goal ETAs
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '18px' }}>
          <div className="neu-inset-sm" style={{ padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Simulated Weekly Pace</span>
              <strong style={{ color: 'var(--accent-emerald)' }}>{(simPaceKgWk * mult).toFixed(2)} {unit}/wk</strong>
            </div>
            <input
              type="range"
              min={0.2}
              max={2.0}
              step={0.05}
              value={simPaceKgWk}
              onChange={(e) => setSimPaceKgWk(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#10b981' }}
            />
          </div>

          <div className="neu-inset-sm" style={{ padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Simulated Boost Day</span>
              <strong style={{ color: 'var(--accent-cyan)' }}>+{simBoostDay} days</strong>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              step={7}
              value={simBoostDay}
              onChange={(e) => setSimBoostDay(parseInt(e.target.value, 10))}
              style={{ width: '100%', accentColor: '#06b6d4' }}
            />
          </div>

          <div className="neu-inset-sm" style={{ padding: '14px' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Simulated Goal ETA</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-emerald)', marginTop: '4px' }}>
              {simGoalDate}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {simDaysToGoal > 0 ? `${simDaysToGoal} days to ${toUnit(goalTargetKg).toFixed(1)} ${unit}` : 'Target already met!'}
            </div>
          </div>
        </div>

        <div style={{ height: '300px', width: '100%' }}>
          <Line data={whatIfData} options={makeLineOptions(`Projected Weight (${unit})`)} />
        </div>
      </div>
      </>
      )}

      {activeView === 'dose' && (
      <>
      {/* SECTION 4: Ozempic / Mounjaro Dose Upgrade Forecast & Decay Reset Simulation */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.16)', color: '#a855f7' }}>
              <Syringe size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Next Dose Upgrade Window &amp; Decay Reset Forecast
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Select your current Ozempic or Mounjaro mg dose to forecast your optimal step-up window
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Ozempic / Mounjaro Dose Selector */}
        <div style={{
          padding: '16px',
          borderRadius: '16px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          marginBottom: '18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '14px',
          alignItems: 'end',
        }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '6px' }}>
              Medication
            </label>
            <div className="pill-selector">
              {(['none', 'mounjaro', 'ozempic'] as Glp1Medication[]).map((med) => (
                <button
                  key={med}
                  type="button"
                  className={`pill-btn ${medicationProfile.medication === med ? 'active' : ''}`}
                  style={{ flex: 1, fontSize: '0.78rem', padding: '6px 8px' }}
                  onClick={() => {
                    const defaultMg = med === 'mounjaro' ? 2.5 : med === 'ozempic' ? 0.25 : 0;
                    onUpdateMedicationProfile({
                      ...medicationProfile,
                      medication: med,
                      currentDoseMg: defaultMg,
                    });
                  }}
                >
                  {med === 'none' ? 'None' : med === 'mounjaro' ? 'Mounjaro' : 'Ozempic'}
                </button>
              ))}
            </div>
          </div>

          {medicationProfile.medication !== 'none' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '6px' }}>
                  Current Shot Dose (mg)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {MEDICATION_DOSE_STEPS[medicationProfile.medication].map((mg) => (
                    <button
                      key={mg}
                      type="button"
                      onClick={() => onUpdateMedicationProfile({ ...medicationProfile, currentDoseMg: mg })}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '10px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: medicationProfile.currentDoseMg === mg ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.12)',
                        background: medicationProfile.currentDoseMg === mg ? 'rgba(16, 185, 129, 0.22)' : 'rgba(0,0,0,0.28)',
                        color: medicationProfile.currentDoseMg === mg ? '#10b981' : 'var(--text-muted)',
                      }}
                    >
                      {mg} mg
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '6px' }}>
                  Started Current Dose On
                </label>
                <input
                  type="date"
                  className="form-input"
                  value={medicationProfile.doseStartDate}
                  onChange={(e) => onUpdateMedicationProfile({ ...medicationProfile, doseStartDate: e.target.value })}
                  style={{ padding: '7px 12px', fontSize: '0.84rem' }}
                />
              </div>
            </>
          )}
        </div>

        <div style={{
          padding: '14px 16px',
          borderRadius: '12px',
          background: 'rgba(6, 182, 212, 0.1)',
          borderLeft: '4px solid #06b6d4',
          color: 'var(--text-main)',
          fontSize: '0.86rem',
          marginBottom: '18px',
        }}>
          {medInfo.isActive ? (
            <>
              <strong>
                {medInfo.medName} — {medInfo.currentMg} mg ({medInfo.weeksOnDose} weeks on dose):
              </strong>{' '}
              {medInfo.isMaxDose ? (
                <>You are on the maximum standard dose ({medInfo.currentMg} mg). Current predicted velocity is <strong style={{ color: '#10b981' }}>{formatRateValue(analytics.expParams.currentVelocityKgPerWk, unit)} {unit}/wk</strong>.</>
              ) : medInfo.eligibleForUpgrade ? (
                <>
                  Past the 4-week titration interval and eligible for <strong style={{ color: '#06b6d4' }}>{medInfo.nextMg} mg</strong>. Current predicted velocity is{' '}
                  <strong style={{ color: '#10b981' }}>{formatRateValue(analytics.expParams.currentVelocityKgPerWk, unit)} {unit}/wk</strong> —{' '}
                  {analytics.expParams.currentVelocityKgPerWk >= 0.8
                    ? `holding ${medInfo.currentMg} mg preserves your ${medInfo.nextMg} mg lever while momentum is strong.`
                    : `good window to discuss stepping up ${medInfo.currentMg} mg → ${medInfo.nextMg} mg with your clinician.`}
                </>
              ) : (
                <>
                  <strong>{medInfo.daysUntil4WeekEligible} days remaining</strong> before standard 4-week eligibility for <strong style={{ color: '#06b6d4' }}>{medInfo.nextMg} mg</strong>. Current predicted velocity:{' '}
                  <strong style={{ color: '#10b981' }}>{formatRateValue(analytics.expParams.currentVelocityKgPerWk, unit)} {unit}/wk</strong>.
                </>
              )}
            </>
          ) : (
            <>
              <strong>Current Predicted Velocity:</strong>{' '}
              <span style={{ color: '#10b981', fontWeight: 700 }}>
                {formatRateValue(analytics.expParams.currentVelocityKgPerWk, unit)} {unit}/week
              </span>{' '}
              — {analytics.resetTriggers.current.action}
            </>
          )}
        </div>

        <div style={{ overflowX: 'auto', marginBottom: '22px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '9px 12px' }}>Phase / Trigger</th>
                <th style={{ padding: '9px 12px' }}>Target Date</th>
                <th style={{ padding: '9px 12px' }}>Days from Now</th>
                <th style={{ padding: '9px 12px' }}>Est. Weight</th>
                <th style={{ padding: '9px 12px' }}>Predicted Rate</th>
                <th style={{ padding: '9px 12px' }}>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {resetRows.map((row, idx) => {
                const actionText =
                  medInfo.isActive && medInfo.nextMg
                    ? idx === 0
                      ? `Hold ${medInfo.currentMg} mg while velocity remains strong.`
                      : idx === 1
                      ? `Early upgrade option: ${medInfo.currentMg} mg → ${medInfo.nextMg} mg to sustain high momentum.`
                      : `Conservative upgrade window: ${medInfo.currentMg} mg → ${medInfo.nextMg} mg as velocity enters plateau zone.`
                    : row.action;
                return (
                  <tr key={row.label} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 600, color: 'var(--text-main)' }}>{row.label}</td>
                    <td style={{ padding: '9px 12px', color: 'var(--text-main)' }}>{row.triggerDate || 'Not reached in 18m'}</td>
                    <td style={{ padding: '9px 12px', color: 'var(--text-muted)' }}>{row.daysFromNow !== null ? row.daysFromNow : '—'}</td>
                    <td style={{ padding: '9px 12px', color: 'var(--text-main)' }}>
                      {row.estWeightKg !== null ? `${formatWeightValue(row.estWeightKg, unit)} ${unit}` : '—'}
                    </td>
                    <td style={{ padding: '9px 12px', color: '#06b6d4' }}>
                      {formatRateValue(row.predictedRateKgPerWk, unit)} {unit}/wk
                    </td>
                    <td style={{ padding: '9px 12px', color: 'var(--text-muted)' }}>{actionText}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '10px' }}>
              Predicted Weekly Loss Velocity ({unit}/week)
            </h4>
            <div style={{ height: '300px', width: '100%' }}>
              <Line data={chart5AData} options={makeLineOptions(`Velocity (${unit}/wk)`)} />
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '10px' }}>
              Simulated Decay Reset: {holdLabel} vs. 0.80 vs. 0.50 Triggers
            </h4>
            <div style={{ height: '300px', width: '100%' }}>
              <Line data={chart5BData} options={makeLineOptions(`Projected Weight (${unit})`)} />
            </div>
          </div>
        </div>

        <div style={{
          marginTop: '18px',
          padding: '12px 14px',
          borderRadius: '10px',
          background: 'rgba(245, 158, 11, 0.1)',
          borderLeft: '3px solid #f59e0b',
          color: '#f59e0b',
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>Clinical Note:</strong> Forecasts and dose upgrade windows are mathematical estimates derived from your historical curve. Always confirm any Ozempic/Mounjaro titration with your prescribing clinician.
          </span>
        </div>
      </div>

      </>
      )}

      {activeView === 'muscle' && (
      <>
      {/* SECTION 5: Muscle Mass Preservation Monitor (#3) */}
      {muscleStats && (
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
                <Dumbbell size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Muscle Mass Preservation Monitor
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Fat Mass vs. Lean (Fat-Free) Mass trajectory to protect metabolic health during weight loss
                </p>
              </div>
            </div>

            <div style={{
              padding: '6px 12px',
              borderRadius: '10px',
              fontSize: '0.78rem',
              fontWeight: 700,
              background:
                muscleStats.leanLossSharePct <= 22
                  ? 'rgba(16, 185, 129, 0.15)'
                  : muscleStats.leanLossSharePct <= 30
                  ? 'rgba(245, 158, 11, 0.15)'
                  : 'rgba(244, 63, 94, 0.15)',
              color:
                muscleStats.leanLossSharePct <= 22
                  ? '#10b981'
                  : muscleStats.leanLossSharePct <= 30
                  ? '#f59e0b'
                  : '#f43f5e',
            }}>
              Lean Share of Loss: {muscleStats.leanLossSharePct.toFixed(1)}%{' '}
              {muscleStats.leanLossSharePct <= 22
                ? '(Optimal Preservation)'
                : muscleStats.leanLossSharePct <= 30
                ? '(Watch Protein Intake)'
                : '(High Lean Loss — Boost Protein & Lifting)'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Fat Mass Lost</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#10b981', marginTop: '4px' }}>
                {muscleStats.fatLostKg >= 0 ? '-' : '+'}{formatWeightValue(Math.abs(muscleStats.fatLostKg), unit)} {unit}
              </div>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Lean Mass Change</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f59e0b', marginTop: '4px' }}>
                {muscleStats.leanLostKg >= 0 ? '-' : '+'}{formatWeightValue(Math.abs(muscleStats.leanLostKg), unit)} {unit}
              </div>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Current Lean Mass</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#06b6d4', marginTop: '4px' }}>
                {formatWeightValue(muscleStats.last.leanKg, unit)} {unit}
              </div>
            </div>
          </div>

          <div style={{ height: '290px', width: '100%' }}>
            <Line
              data={{
                labels: muscleStats.points.map((p) => p.date),
                datasets: [
                  {
                    label: `Fat Mass (${unit})`,
                    data: muscleStats.points.map((p) => toUnit(p.fatKg)),
                    borderColor: '#f43f5e',
                    backgroundColor: 'rgba(244, 63, 94, 0.12)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.5,
                    pointRadius: 2.5,
                  },
                  {
                    label: `Lean / Fat-Free Mass (${unit})`,
                    data: muscleStats.points.map((p) => toUnit(p.leanKg)),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.5,
                    pointRadius: 2.5,
                  },
                ],
              }}
              options={makeLineOptions(`Mass (${unit})`)}
            />
          </div>
        </div>
      )}

      </>
      )}
    </div>
  );
};
