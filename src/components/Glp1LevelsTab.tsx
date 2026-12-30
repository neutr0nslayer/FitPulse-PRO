import React, { useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { ChartOptions } from 'chart.js';
import {
  Activity,
  Syringe,
  Clock,
  Calendar,
  TrendingUp,
  Layers,
  Info,
  BarChart3,
} from 'lucide-react';
import {
  Glp1Medication,
  ShotLog,
  UnitSystem,
  UserExtras,
  WeightRecord,
} from '../types/health';
import { convertWeight } from '../utils/storage';

interface Glp1LevelsTabProps {
  extras: UserExtras;
  records: WeightRecord[];
  unit: UnitSystem;
}

type RangeFilter = '30D' | '90D' | '6M' | 'ALL';

interface DosePhase {
  key: string;
  medication: 'ozempic' | 'mounjaro';
  doseMg: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  shotCount: number;
  totalMg: number;
  daysOnDose: number;
  weeksOnDose: number;
  monthsOnDose: number;
  weightDeltaKg: number | null;
}

// Population pharmacokinetic parameters (1-compartment first-order absorption & elimination)
// Mounjaro (Tirzepatide): t1/2 ≈ 5.0 days, tmax ≈ 1.0–1.5 days
// Ozempic (Semaglutide):  t1/2 ≈ 7.0 days, tmax ≈ 1.5–2.0 days
function getPkParams(med: Glp1Medication): { halfLifeDays: number; ka: number; ke: number; label: string } {
  if (med === 'ozempic') {
    const halfLifeDays = 7.0;
    const ke = Math.LN2 / halfLifeDays;
    const ka = 1.15; // peaks around ~1.8 days
    return { halfLifeDays, ka, ke, label: 'Ozempic (Semaglutide)' };
  }
  const halfLifeDays = 5.0;
  const ke = Math.LN2 / halfLifeDays;
  const ka = 1.7; // peaks around ~1.25 days
  return { halfLifeDays, ka, ke, label: 'Mounjaro (Tirzepatide)' };
}

/**
 * Normalized Bateman contribution of a single dose at dtDays >= 0 after injection.
 * Peaks at ~1.0 * doseMg around tmax, then decays exponentially with half-life t1/2.
 */
function singleShotAmountMg(doseMg: number, dtDays: number, ka: number, ke: number): number {
  if (dtDays < 0 || doseMg <= 0) return 0;
  if (dtDays === 0) return doseMg * 0.05; // immediate post-injection baseline
  const tPeak = Math.log(ka / ke) / (ka - ke);
  const peakFactor = Math.exp(-ke * tPeak) - Math.exp(-ka * tPeak);
  if (peakFactor <= 0) return doseMg * Math.exp(-ke * dtDays);
  const raw = Math.exp(-ke * dtDays) - Math.exp(-ka * dtDays);
  return Math.max(0, doseMg * (raw / peakFactor));
}

function parseDayMs(dateStr: string): number {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 9, 0, 0).getTime();
}

function formatShortDate(ms: number): string {
  const dt = new Date(ms);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const Glp1LevelsTab: React.FC<Glp1LevelsTabProps> = ({ extras, records, unit }) => {
  const [range, setRange] = useState<RangeFilter>('90D');

  const sortedShots = useMemo<ShotLog[]>(() => {
    return [...extras.shotLogs].sort((a, b) => a.date.localeCompare(b.date));
  }, [extras.shotLogs]);

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [records]);

  // Active medication & dose (derived from latest shot if available, else medicationProfile)
  const latestShot = sortedShots.length > 0 ? sortedShots[sortedShots.length - 1] : null;
  const activeMed: Glp1Medication =
    latestShot?.medication ||
    (extras.medicationProfile.medication !== 'none' ? extras.medicationProfile.medication : 'mounjaro');
  const activeDoseMg = latestShot?.doseMg || extras.medicationProfile.currentDoseMg || 0;
  const pk = getPkParams(activeMed);

  // Group consecutive dose phases (handles step-ups, step-downs, or medication switches)
  const dosePhases = useMemo<DosePhase[]>(() => {
    if (sortedShots.length === 0) return [];
    const nowMs = Date.now();
    const intervalDays = extras.medicationProfile.shotIntervalDays || 7;
    const rawGroups: { medication: 'ozempic' | 'mounjaro'; doseMg: number; shots: ShotLog[] }[] = [];

    for (const shot of sortedShots) {
      const prev = rawGroups[rawGroups.length - 1];
      if (prev && prev.medication === shot.medication && prev.doseMg === shot.doseMg) {
        prev.shots.push(shot);
      } else {
        rawGroups.push({ medication: shot.medication, doseMg: shot.doseMg, shots: [shot] });
      }
    }

    return rawGroups.map((g, idx) => {
      const isCurrent = idx === rawGroups.length - 1;
      const startDate = g.shots[0].date;
      const startMs = parseDayMs(startDate);
      const nextGroupStartMs = !isCurrent ? parseDayMs(rawGroups[idx + 1].shots[0].date) : null;
      const lastShotMs = parseDayMs(g.shots[g.shots.length - 1].date);

      const endMs = isCurrent
        ? Math.max(nowMs, lastShotMs + intervalDays * 86400000)
        : (nextGroupStartMs || lastShotMs + intervalDays * 86400000);

      const effectiveEndForDuration = isCurrent ? Math.max(nowMs, lastShotMs) : endMs;
      // Add 1 shot interval when only 1 shot was logged so 1 shot on a 7-day cadence reads >= 1.0 wk if completed
      const rawDays = Math.max(1, (effectiveEndForDuration - startMs) / 86400000);
      const daysOnDose = isCurrent ? rawDays : Math.max(g.shots.length * intervalDays, rawDays);
      const weeksOnDose = daysOnDose / 7;
      const monthsOnDose = daysOnDose / 30.4375;

      // Cross-reference weight delta during this dose phase
      let weightDeltaKg: number | null = null;
      if (sortedRecords.length >= 2) {
        const phaseEndMs = isCurrent ? nowMs + 86400000 : endMs;
        const inWindow = sortedRecords.filter((r) => {
          const rms = parseDayMs(r.startTime);
          return rms >= startMs - 3 * 86400000 && rms <= phaseEndMs + 3 * 86400000;
        });
        if (inWindow.length >= 2) {
          weightDeltaKg = inWindow[inWindow.length - 1].weight - inWindow[0].weight;
        }
      }

      return {
        key: `${idx}-${g.medication}-${g.doseMg}-${startDate}`,
        medication: g.medication,
        doseMg: g.doseMg,
        startDate,
        endDate: isCurrent ? 'Present' : rawGroups[idx + 1].shots[0].date,
        isCurrent,
        shotCount: g.shots.length,
        totalMg: g.shots.reduce((sum, s) => sum + s.doseMg, 0),
        daysOnDose,
        weeksOnDose,
        monthsOnDose,
        weightDeltaKg,
      };
    });
  }, [sortedShots, sortedRecords, extras.medicationProfile.shotIntervalDays]);

  const currentPhase = dosePhases.length > 0 ? dosePhases[dosePhases.length - 1] : null;

  // Aggregate Average Weight Loss per Week by Dose Tier (e.g. 2.5 mg, 5 mg, 7.5 mg, 10 mg...)
  const doseVelocityStats = useMemo(() => {
    const byDose = new Map<
      number,
      {
        doseMg: number;
        totalWeeks: number;
        totalWeightLostKg: number;
        hasWeightData: boolean;
        shotCount: number;
        isCurrent: boolean;
      }
    >();

    for (const phase of dosePhases) {
      const existing = byDose.get(phase.doseMg) || {
        doseMg: phase.doseMg,
        totalWeeks: 0,
        totalWeightLostKg: 0,
        hasWeightData: false,
        shotCount: 0,
        isCurrent: false,
      };
      existing.shotCount += phase.shotCount;
      if (phase.isCurrent) existing.isCurrent = true;
      if (phase.weightDeltaKg !== null && phase.weeksOnDose > 0) {
        existing.totalWeeks += phase.weeksOnDose;
        existing.totalWeightLostKg += -phase.weightDeltaKg; // positive = weight lost
        existing.hasWeightData = true;
      }
      byDose.set(phase.doseMg, existing);
    }

    return Array.from(byDose.values())
      .sort((a, b) => a.doseMg - b.doseMg)
      .map((item) => {
        const lossPerWeekKg = item.hasWeightData && item.totalWeeks > 0 ? item.totalWeightLostKg / item.totalWeeks : null;
        return {
          ...item,
          lossPerWeekUnit: lossPerWeekKg !== null ? Number(convertWeight(lossPerWeekKg, 'kg', unit).toFixed(2)) : null,
          totalLostUnit: item.hasWeightData ? Number(convertWeight(item.totalWeightLostKg, 'kg', unit).toFixed(1)) : null,
        };
      });
  }, [dosePhases, unit]);

  const bestDoseStat = useMemo(() => {
    const valid = doseVelocityStats.filter((d) => d.lossPerWeekUnit !== null);
    if (valid.length === 0) return null;
    return valid.reduce((best, cur) => ((cur.lossPerWeekUnit ?? -999) > (best.lossPerWeekUnit ?? -999) ? cur : best));
  }, [doseVelocityStats]);

  const doseBarData = {
    labels: doseVelocityStats.map((d) => `${d.doseMg} mg${d.isCurrent ? ' (Current)' : ''}`),
    datasets: [
      {
        label: `Avg Weight Loss (${unit}/wk)`,
        data: doseVelocityStats.map((d) => d.lossPerWeekUnit ?? 0),
        backgroundColor: doseVelocityStats.map((d) =>
          (d.lossPerWeekUnit ?? 0) < 0
            ? 'rgba(242, 132, 130, 0.75)'
            : d.isCurrent
              ? 'rgba(169, 154, 245, 0.82)'
              : 'rgba(56, 178, 172, 0.78)'
        ),
        borderColor: doseVelocityStats.map((d) =>
          (d.lossPerWeekUnit ?? 0) < 0
            ? '#F28482'
            : d.isCurrent
              ? '#A99AF5'
              : '#38B2AC'
        ),
        borderWidth: 1.5,
        borderRadius: 10,
        maxBarThickness: 58,
      },
    ],
  };

  const doseBarOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.96)',
        titleColor: '#ffffff',
        bodyColor: '#e2e8f0',
        borderColor: 'rgba(255,255,255,0.14)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        callbacks: {
          label: (ctx) => {
            const stat = doseVelocityStats[ctx.dataIndex];
            if (!stat || stat.lossPerWeekUnit === null) return ' Not enough weight logs on this dose';
            return ` Avg Pace: ${stat.lossPerWeekUnit >= 0 ? '' : '+'}${stat.lossPerWeekUnit.toFixed(2)} ${unit}/wk lost`;
          },
          afterLabel: (ctx) => {
            const stat = doseVelocityStats[ctx.dataIndex];
            if (!stat) return [];
            const lines = [` Shots: ${stat.shotCount} (${stat.totalWeeks.toFixed(1)} wks)`];
            if (stat.totalLostUnit !== null) {
              lines.push(` Net Change: ${stat.totalLostUnit >= 0 ? '-' : '+'}${Math.abs(stat.totalLostUnit).toFixed(1)} ${unit}`);
            }
            return lines;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#6F8C7E', font: { family: 'Outfit', size: 12, weight: 'bold' } },
      },
      y: {
        title: {
          display: true,
          text: `Weight Loss (${unit} / week)`,
          color: '#38B2AC',
          font: { family: 'Outfit', size: 12, weight: 'bold' },
        },
        grid: { color: 'rgba(111, 140, 126, 0.14)' },
        ticks: { color: '#6F8C7E', font: { size: 11 } },
      },
    },
  };

  // Total therapy stats across all logged shots
  const totalStats = useMemo(() => {
    if (sortedShots.length === 0) {
      return { totalShots: 0, totalMg: 0, totalWeeks: 0, totalMonths: 0 };
    }
    const firstMs = parseDayMs(sortedShots[0].date);
    const days = Math.max(1, (Date.now() - firstMs) / 86400000);
    return {
      totalShots: sortedShots.length,
      totalMg: sortedShots.reduce((s, x) => s + x.doseMg, 0),
      totalWeeks: days / 7,
      totalMonths: days / 30.4375,
    };
  }, [sortedShots]);

  // Pharmacokinetic time-series (historical + 14-day projected decay)
  const pkSeries = useMemo(() => {
    if (sortedShots.length === 0) {
      return {
        nowLevelMg: 0,
        lastPeakMg: 0,
        nextTroughMg: 0,
        labels: [] as string[],
        histData: [] as (number | null)[],
        projData: [] as (number | null)[],
        shotMarkerData: [] as (number | null)[],
        shotMetaByIndex: {} as Record<number, ShotLog>,
      };
    }

    const nowMs = Date.now();
    const firstShotMs = parseDayMs(sortedShots[0].date);
    const rangeDays = range === '30D' ? 30 : range === '90D' ? 90 : range === '6M' ? 180 : 9999;
    const windowStartMs = range === 'ALL' ? firstShotMs : Math.max(firstShotMs, nowMs - rangeDays * 86400000);
    const projEndMs = nowMs + 14 * 86400000;

    // Precompute shot timestamps & PK params
    const parsedShots = sortedShots.map((s) => ({
      shot: s,
      ms: parseDayMs(s.date),
      pk: getPkParams(s.medication),
    }));

    const evalAtMs = (tMs: number): number => {
      let total = 0;
      for (const ps of parsedShots) {
        if (tMs >= ps.ms) {
          const dtDays = (tMs - ps.ms) / 86400000;
          if (dtDays <= ps.pk.halfLifeDays * 7) {
            total += singleShotAmountMg(ps.shot.doseMg, dtDays, ps.pk.ka, ps.pk.ke);
          }
        }
      }
      return Number(total.toFixed(2));
    };

    // Step size: 12 hours for <= 90D, 24 hours for longer windows to keep chart crisp & fast
    const stepHours = (projEndMs - windowStartMs) / 86400000 > 120 ? 24 : 12;
    const stepMs = stepHours * 3600000;

    const timestamps: number[] = [];
    for (let t = windowStartMs; t <= projEndMs; t += stepMs) {
      timestamps.push(t);
    }
    // Ensure "now" is included cleanly
    if (timestamps.length === 0 || Math.abs(timestamps[timestamps.length - 1] - projEndMs) > stepMs / 2) {
      timestamps.push(projEndMs);
    }

    const labels: string[] = [];
    const histData: (number | null)[] = [];
    const projData: (number | null)[] = [];
    const shotMarkerData: (number | null)[] = [];
    const shotMetaByIndex: Record<number, ShotLog> = {};

    // Map each shot in range to its closest timestamp index
    const shotIndexMap = new Map<number, ShotLog>();
    for (const ps of parsedShots) {
      if (ps.ms >= windowStartMs - stepMs && ps.ms <= nowMs + stepMs) {
        let bestIdx = -1;
        let bestDiff = Infinity;
        for (let i = 0; i < timestamps.length; i++) {
          const diff = Math.abs(timestamps[i] - ps.ms);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) shotIndexMap.set(bestIdx, ps.shot);
      }
    }

    let lastHistIdx = -1;
    timestamps.forEach((t, idx) => {
      const val = evalAtMs(t);
      const isFuture = t > nowMs;
      labels.push(formatShortDate(t));
      if (!isFuture) {
        histData.push(val);
        projData.push(null);
        lastHistIdx = idx;
      } else {
        histData.push(null);
        projData.push(val);
      }

      const shotAtIdx = shotIndexMap.get(idx);
      if (shotAtIdx) {
        // Plot marker at post-shot peak (+1.2d) or injection point so user clearly sees shot day
        shotMarkerData.push(val);
        shotMetaByIndex[idx] = shotAtIdx;
      } else {
        shotMarkerData.push(null);
      }
    });

    // Bridge last historical point into projection line so there is no visual gap
    if (lastHistIdx >= 0 && lastHistIdx + 1 < projData.length) {
      projData[lastHistIdx] = histData[lastHistIdx];
    }

    const nowLevelMg = evalAtMs(nowMs);
    const lastShotMs = parsedShots[parsedShots.length - 1].ms;
    const lastPeakMg = Math.max(
      evalAtMs(lastShotMs + 1.0 * 86400000),
      evalAtMs(lastShotMs + 1.5 * 86400000),
      evalAtMs(lastShotMs + 2.0 * 86400000),
      nowLevelMg
    );
    const nextShotMs = lastShotMs + (extras.medicationProfile.shotIntervalDays || 7) * 86400000;
    const nextTroughMg = evalAtMs(Math.max(nowMs, nextShotMs));

    return {
      nowLevelMg,
      lastPeakMg,
      nextTroughMg,
      labels,
      histData,
      projData,
      shotMarkerData,
      shotMetaByIndex,
    };
  }, [sortedShots, range, extras.medicationProfile.shotIntervalDays]);

  const chartData = {
    labels: pkSeries.labels,
    datasets: [
      {
        label: 'Estimated Active GLP-1 (mg)',
        data: pkSeries.histData,
        borderColor: '#38B2AC',
        backgroundColor: 'rgba(56, 178, 172, 0.18)',
        fill: true,
        borderWidth: 2.5,
        tension: 0.32,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
      {
        label: '14-Day Decay Projection (mg)',
        data: pkSeries.projData,
        borderColor: '#A99AF5',
        backgroundColor: 'rgba(169, 154, 245, 0.08)',
        borderDash: [6, 5],
        fill: true,
        borderWidth: 2.2,
        tension: 0.32,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
      {
        label: 'Injection Logged',
        data: pkSeries.shotMarkerData,
        borderColor: '#f59e0b',
        backgroundColor: '#f59e0b',
        pointStyle: 'rectRot',
        pointRadius: 6,
        pointHoverRadius: 8,
        showLine: false,
      },
    ],
  };

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          color: '#6F8C7E',
          font: { family: 'Outfit', size: 12 },
          usePointStyle: true,
          padding: 14,
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.96)',
        titleColor: '#ffffff',
        bodyColor: '#e2e8f0',
        borderColor: 'rgba(255,255,255,0.14)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        callbacks: {
          afterBody: (items) => {
            const idx = items[0]?.dataIndex;
            if (idx !== undefined && pkSeries.shotMetaByIndex[idx]) {
              const s = pkSeries.shotMetaByIndex[idx];
              return [
                `Shot: ${s.medication.toUpperCase()} ${s.doseMg} mg`,
                `Site: ${s.site}`,
                ...(s.notes ? [`Note: ${s.notes}`] : []),
              ];
            }
            return [];
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(111, 140, 126, 0.14)' },
        ticks: { color: '#6F8C7E', maxTicksLimit: 10, font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Estimated Active Level (mg)',
          color: '#38B2AC',
          font: { family: 'Outfit', size: 12, weight: 'bold' },
        },
        grid: { color: 'rgba(111, 140, 126, 0.14)' },
        ticks: { color: '#6F8C7E', font: { size: 11 } },
      },
    },
  };

  if (sortedShots.length === 0) {
    return (
      <div className="glass-card" style={{ padding: '36px 24px', textAlign: 'center' }}>
        <Activity size={36} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
          No GLP-1 Injections Logged Yet
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '500px', margin: '0 auto' }}>
          Log your Ozempic or Mounjaro shots in <strong>GLP-1 → Injection Log</strong> to see your estimated active medication curve, peak/trough levels, time on current dose, and full previous dose history.
        </p>
      </div>
    );
  }

  return (
    <div className="section-stack">
      {/* 1. Top 4 Dose & Body Level KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div>
              <div className="kpi-tile-label">Current Drug &amp; Dose</div>
              <div className="kpi-tile-value" style={{ color: 'var(--accent)' }}>
                {activeDoseMg} mg
              </div>
            </div>
            <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.14)', color: '#a855f7' }}>
              <Syringe size={19} />
            </div>
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            {pk.label} • t½ {pk.halfLifeDays}d
          </div>
        </div>

        <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div>
              <div className="kpi-tile-label">Time on Current Dose</div>
              <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
                {currentPhase ? `${currentPhase.monthsOnDose.toFixed(1)} mo` : '—'}
              </div>
            </div>
            <div style={{ padding: '9px', borderRadius: '12px', background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              <Clock size={19} />
            </div>
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            {currentPhase
              ? `${currentPhase.weeksOnDose.toFixed(1)} weeks • ${currentPhase.shotCount} shot${currentPhase.shotCount > 1 ? 's' : ''}`
              : 'No active phase'}
          </div>
        </div>

        <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div>
              <div className="kpi-tile-label">Est. GLP-1 in Body Now</div>
              <div className="kpi-tile-value" style={{ color: 'var(--accent-cyan)' }}>
                {pkSeries.nowLevelMg.toFixed(2)} mg
              </div>
            </div>
            <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.14)', color: 'var(--accent-cyan)' }}>
              <Activity size={19} />
            </div>
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            Last Peak: {pkSeries.lastPeakMg.toFixed(2)} mg • Next Trough: {pkSeries.nextTroughMg.toFixed(2)} mg
          </div>
        </div>

        <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div>
              <div className="kpi-tile-label">Total GLP-1 Therapy</div>
              <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
                {totalStats.totalMonths.toFixed(1)} mo
              </div>
            </div>
            <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.14)', color: 'var(--accent-amber)' }}>
              <Calendar size={19} />
            </div>
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            {totalStats.totalWeeks.toFixed(1)} wks • {totalStats.totalShots} shots ({totalStats.totalMg.toFixed(1)} mg)
          </div>
        </div>
      </div>

      {/* 2. Estimated GLP-1 Body Concentration Rise & Decay Chart */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              <TrendingUp size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Estimated GLP-1 Level in Body (Rise &amp; Decay)
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Shows post-injection surge and gradual half-life decay ({pk.halfLifeDays}-day half-life) plus 14-day taper projection
              </p>
            </div>
          </div>

          <div className="pill-selector">
            {(['30D', '90D', '6M', 'ALL'] as RangeFilter[]).map((r) => (
              <button
                key={r}
                type="button"
                className={`pill-btn ${range === r ? 'active' : ''}`}
                onClick={() => setRange(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div style={{ height: '340px', width: '100%', position: 'relative' }}>
          <Line data={chartData} options={chartOptions} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginTop: '12px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          <Info size={14} style={{ flexShrink: 0 }} />
          <span>
            Pharmacokinetic visualization based on published population half-lives (5 days for Tirzepatide / Mounjaro, 7 days for Semaglutide / Ozempic). Individual absorption varies; not a clinical blood level measurement.
          </span>
        </div>
      </div>

      {/* 2B. Weight Loss per Week vs. Dose Tier Bar Chart */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(169, 154, 245, 0.16)', color: 'var(--accent-violet)' }}>
              <BarChart3 size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Weight Loss per Week vs. Dose ({doseVelocityStats.map((d) => d.doseMg).join(', ')} mg)
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Compares average weekly weight-loss velocity across each dose strength you have taken
              </p>
            </div>
          </div>

          {bestDoseStat && bestDoseStat.lossPerWeekUnit !== null && (
            <div
              className="neu-inset-sm"
              style={{
                padding: '7px 12px',
                borderRadius: '10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--accent)',
              }}
            >
              Top Pace: {bestDoseStat.doseMg} mg ({bestDoseStat.lossPerWeekUnit.toFixed(2)} {unit}/wk)
            </div>
          )}
        </div>

        {doseVelocityStats.some((d) => d.lossPerWeekUnit !== null) ? (
          <div style={{ height: '290px', width: '100%', position: 'relative' }}>
            <Bar data={doseBarData} options={doseBarOptions} />
          </div>
        ) : (
          <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            Log at least 2 weigh-ins during a dose phase to compare weekly weight loss across dose strengths.
          </div>
        )}
      </div>

      {/* 3. Dose Phase Breakdown Table (Current & All Previous Doses) */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-violet)' }}>
            <Layers size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Current &amp; Previous Dose History Breakdown
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Weeks, months, shot counts, cumulative mg, and weight change across every dose tier
            </p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Medication &amp; Dose</th>
                <th style={{ padding: '10px 12px' }}>Date Range</th>
                <th style={{ padding: '10px 12px' }}>Weeks on Dose</th>
                <th style={{ padding: '10px 12px' }}>Months on Dose</th>
                <th style={{ padding: '10px 12px' }}>Shots Taken</th>
                <th style={{ padding: '10px 12px' }}>Total mg</th>
                <th style={{ padding: '10px 12px' }}>Weight Change</th>
              </tr>
            </thead>
            <tbody>
              {[...dosePhases].reverse().map((phase) => {
                const deltaDisplay =
                  phase.weightDeltaKg !== null
                    ? convertWeight(phase.weightDeltaKg, 'kg', unit)
                    : null;
                return (
                  <tr key={phase.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-main)' }}>
                      <span style={{ textTransform: 'capitalize' }}>{phase.medication}</span>{' '}
                      <span style={{ color: 'var(--accent)' }}>{phase.doseMg} mg</span>
                      {phase.isCurrent && (
                        <span
                          style={{
                            marginLeft: '8px',
                            fontSize: '0.68rem',
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                            fontWeight: 700,
                          }}
                        >
                          Current
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {phase.startDate} → {phase.endDate}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-main)', fontWeight: 600 }}>
                      {phase.weeksOnDose.toFixed(1)} wks
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-main)' }}>
                      {phase.monthsOnDose.toFixed(1)} mo
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-main)' }}>
                      {phase.shotCount}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>
                      {phase.totalMg.toFixed(1)} mg
                    </td>
                    <td
                      style={{
                        padding: '10px 12px',
                        fontWeight: 700,
                        color:
                          deltaDisplay === null
                            ? 'var(--text-muted)'
                            : deltaDisplay <= 0
                              ? 'var(--accent)'
                              : 'var(--accent-amber)',
                      }}
                    >
                      {deltaDisplay === null
                        ? '—'
                        : `${deltaDisplay > 0 ? '+' : ''}${deltaDisplay.toFixed(1)} ${unit}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
