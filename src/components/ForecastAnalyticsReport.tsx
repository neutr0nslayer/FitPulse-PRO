import React, { useMemo } from 'react';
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
} from 'lucide-react';
import { GoalTarget, UnitSystem, WeightRecord } from '../types/health';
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

        if (band.label && rectHeight >= 18) {
          ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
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
}) => {
  const analytics = useMemo(
    () => computeReportAnalytics(records, goal, defaultHeightCm),
    [records, goal, defaultHeightCm]
  );

  const mult = unit === 'lbs' ? 2.20462 : 1;
  const toUnit = (kg: number) => convertWeight(kg, 'kg', unit);

  if (!analytics.hasEnoughData) {
    return (
      <div className="glass-card" style={{ padding: '36px 24px', textAlign: 'center', marginBottom: '24px' }}>
        <Compass size={36} color="#06b6d4" style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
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

  const bmiBands: ShadedBand[] = analytics.bmiZones.map((z) => ({
    min: toUnit(z.minKg),
    max: toUnit(z.maxKg),
    color: z.color,
    label: z.label,
  }));
  const bmiZonePlugin = useMemo(() => createShadedZonesPlugin(bmiBands), [analytics.bmiZones, unit]);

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
        grid: { color: 'rgba(255,255,255,0.05)' },
        ticks: { color: '#6b7280', maxTicksLimit: 10, font: { size: 11 } },
      },
      y: {
        title: { display: true, text: `Weight (${unit})`, color: '#94a3b8', font: { size: 12, weight: 'bold' } },
        grid: { color: 'rgba(255,255,255,0.05)' },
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
  const healthyZoneBands: ShadedBand[] = [
    {
      min: 0.5 * mult,
      max: 1.0 * mult,
      color: 'rgba(245, 158, 11, 0.14)',
      label: `Healthy Pace (${(0.5 * mult).toFixed(1)}–${(1.0 * mult).toFixed(1)} ${unit}/wk)`,
    },
  ];
  const velocityZonePlugin = useMemo(() => createShadedZonesPlugin(healthyZoneBands), [unit]);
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
        borderColor: '#e2e8f0',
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
  const chart5BData = {
    labels: c5Labels,
    datasets: [
      {
        label: 'Hold (Current Decay)',
        data: analytics.forecastPoints.map((p) => toUnit(p.expKg)),
        borderColor: '#10b981',
        borderWidth: 2.8,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: 'Early Reset (at 0.80 kg/wk)',
        data: analytics.forecastPoints.map((p) => (p.reset80Kg !== null ? toUnit(p.reset80Kg) : null)),
        borderColor: '#06b6d4',
        borderDash: [6, 3],
        borderWidth: 2.5,
        pointRadius: 0,
        tension: 0.3,
      },
      {
        label: 'Plateau Reset (at 0.50 kg/wk)',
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

  const makeLineOptions = (yTitle: string): ChartOptions<'line'> => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { color: '#9ca3af', usePointStyle: true, padding: 12, font: { family: 'Outfit', size: 11 } },
      },
      tooltip: commonTooltip,
    },
    scales: {
      x: {
        grid: { color: 'rgba(255,255,255,0.05)' },
        ticks: { color: '#6b7280', maxTicksLimit: 9, font: { size: 11 } },
      },
      y: {
        title: { display: true, text: yTitle, color: '#94a3b8', font: { size: 11, weight: 'bold' } },
        grid: { color: 'rgba(255,255,255,0.05)' },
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
        labels: { color: '#9ca3af', usePointStyle: true, padding: 12, font: { family: 'Outfit', size: 11 } },
      },
      tooltip: commonTooltip,
    },
    scales: {
      x: {
        grid: { color: 'rgba(255,255,255,0.05)' },
        ticks: { color: '#94a3b8', font: { size: 11 } },
      },
      y: {
        title: { display: true, text: `Weight Lost (${unit})`, color: '#94a3b8', font: { size: 11, weight: 'bold' } },
        grid: { color: 'rgba(255,255,255,0.05)' },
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '24px' }}>
      {/* Report Summary Banner & KPI Strip */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} color="#10b981" /> Weight Loss Analytics &amp; 1.5-Year Forecast Report
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Data Range: {analytics.startDate} – {analytics.endDate} ({analytics.totalDays} days / {analytics.totalWeeks.toFixed(1)} weeks) • Height: {analytics.heightCm} cm
            </p>
          </div>
          <div style={{
            padding: '6px 12px',
            borderRadius: '10px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.28)',
            color: '#10b981',
            fontSize: '0.78rem',
            fontWeight: 600,
          }}>
            Half-life: ~{Math.round(analytics.expParams.halfLifeDays)}d • Asymptote: {formatWeightValue(analytics.expParams.asymptoteKg, unit)} {unit}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Starting Weight</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>
              {formatWeightValue(analytics.startWeightKg, unit)} {unit}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>BMI {analytics.startBmi.toFixed(1)}</div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Current Weight</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>
              {formatWeightValue(analytics.currentWeightKg, unit)} {unit}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 600, marginTop: '2px' }}>
              BMI {analytics.currentBmi.toFixed(1)} ({(analytics.currentBmi - analytics.startBmi).toFixed(1)} pts)
            </div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Total Weight Lost</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: analytics.totalLostKg >= 0 ? '#10b981' : '#f43f5e', marginTop: '4px' }}>
              {analytics.totalLostKg >= 0 ? '-' : '+'}{formatWeightValue(Math.abs(analytics.totalLostKg), unit)} {unit}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 600, marginTop: '2px' }}>
              {analytics.totalLostPct >= 0 ? '-' : '+'}{Math.abs(analytics.totalLostPct).toFixed(1)}% body weight
            </div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Average Pace</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#06b6d4', marginTop: '4px' }}>
              {formatRateValue(analytics.avgPaceKgPerWeek, unit)} {unit}/wk
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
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
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>
              1. Weight Loss Trajectory, 14-Day Rolling Average &amp; BMI Zones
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

      {/* SECTION 1B: Monthly Weight Lost & Trailing 4-Week Velocity (2-Panel) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: '#fff' }}>Estimated Monthly Weight Lost</h3>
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
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: '#fff' }}>Weight Loss Velocity (Trailing 4-Week Rate)</h3>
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
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>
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

      {/* SECTION 2: Modeling & Out-of-Sample Backtest Table */}
      {analytics.backtest.length > 0 && (
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>
            2. Modeling &amp; {analytics.backtestWindowDays}-Day Out-of-Sample Backtest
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
                    <td style={{ padding: '10px 12px', color: idx === 0 ? '#10b981' : '#e5e7eb', fontWeight: idx === 0 ? 700 : 500 }}>
                      {row.model} {idx === 0 && <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: '6px', background: 'rgba(16,185,129,0.18)', marginLeft: '6px' }}>Best Fit</span>}
                    </td>
                    <td style={{ padding: '10px 12px', color: '#e5e7eb' }}>{(row.maeKg * mult).toFixed(2)} {unit}</td>
                    <td style={{ padding: '10px 12px', color: '#e5e7eb' }}>{(row.rmseKg * mult).toFixed(2)} {unit}</td>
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

      {/* SECTION 3: 1.5-Year Interactive Forecast + Milestone ETA Table */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            <Calendar size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>
              3. Interactive 1.5-Year Weight Forecast (Next 18 Months)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Physiological Exponential Decay (asymptote {formatWeightValue(analytics.expParams.asymptoteKg, unit)} {unit}, half-life ~{Math.round(analytics.expParams.halfLifeDays)}d) projects{' '}
              <strong style={{ color: '#10b981' }}>{formatWeightValue(analytics.expParams.projected540dKg, unit)} {unit}</strong> in 18 months. Click legend items to toggle bands or models.
            </p>
          </div>
        </div>

        <div style={{ height: '420px', width: '100%', marginTop: '14px' }}>
          <Line data={chart4Data} options={makeLineOptions(`Weight (${unit})`)} />
        </div>

        {/* Estimated Milestone Dates */}
        {analytics.milestones.length > 0 && (
          <div style={{ marginTop: '24px' }}>
            <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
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
                      <td style={{ padding: '9px 12px', fontWeight: 600, color: '#fff' }}>{m.label}</td>
                      <td style={{ padding: '9px 12px', color: '#e5e7eb' }}>{formatWeightValue(m.targetWeightKg, unit)} {unit}</td>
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

      {/* SECTION 4: Velocity Decay & Simulated Decay Reset (2-Panel + Table) */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginBottom: '12px' }}>
          4. Plateau Timing &amp; Decay Reset Simulation
        </h3>

        <div style={{
          padding: '14px 16px',
          borderRadius: '12px',
          background: 'rgba(6, 182, 212, 0.1)',
          borderLeft: '4px solid #06b6d4',
          color: '#e2e8f0',
          fontSize: '0.86rem',
          marginBottom: '18px',
        }}>
          <strong>Current Predicted Velocity:</strong>{' '}
          <span style={{ color: '#10b981', fontWeight: 700 }}>
            {formatRateValue(analytics.expParams.currentVelocityKgPerWk, unit)} {unit}/week
          </span>{' '}
          — {analytics.resetTriggers.current.action}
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
              {resetRows.map((row) => (
                <tr key={row.label} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <td style={{ padding: '9px 12px', fontWeight: 600, color: '#fff' }}>{row.label}</td>
                  <td style={{ padding: '9px 12px', color: '#e5e7eb' }}>{row.triggerDate || 'Not reached in 18m'}</td>
                  <td style={{ padding: '9px 12px', color: '#94a3b8' }}>{row.daysFromNow !== null ? row.daysFromNow : '—'}</td>
                  <td style={{ padding: '9px 12px', color: '#e5e7eb' }}>
                    {row.estWeightKg !== null ? `${formatWeightValue(row.estWeightKg, unit)} ${unit}` : '—'}
                  </td>
                  <td style={{ padding: '9px 12px', color: '#06b6d4' }}>
                    {formatRateValue(row.predictedRateKgPerWk, unit)} {unit}/wk
                  </td>
                  <td style={{ padding: '9px 12px', color: '#cbd5e1' }}>{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 600, color: '#e2e8f0', marginBottom: '10px' }}>
              Predicted Weekly Loss Velocity ({unit}/week)
            </h4>
            <div style={{ height: '300px', width: '100%' }}>
              <Line data={chart5AData} options={makeLineOptions(`Velocity (${unit}/wk)`)} />
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 600, color: '#e2e8f0', marginBottom: '10px' }}>
              Simulated Decay Reset: Hold vs. 0.80 vs. 0.50 Triggers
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
          color: '#fde68a',
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>Analytical Note:</strong> Forecasts and reset windows are mathematical projections derived from your historical weight curve. Always consult a qualified clinician before making medical or protocol changes.
          </span>
        </div>
      </div>
    </div>
  );
};
