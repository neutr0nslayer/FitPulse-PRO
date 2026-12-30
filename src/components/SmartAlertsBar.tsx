import React, { useMemo } from 'react';
import { Award, AlertTriangle, Sparkles, Syringe } from 'lucide-react';
import { GoalTarget, UnitSystem, UserExtras, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface SmartAlertsBarProps {
  records: WeightRecord[];
  goal: GoalTarget;
  unit: UnitSystem;
  extras: UserExtras;
  heightCm: number;
}

interface AlertBadge {
  id: string;
  tone: 'emerald' | 'cyan' | 'amber' | 'violet';
  icon: React.ReactNode;
  text: string;
}

export const SmartAlertsBar: React.FC<SmartAlertsBarProps> = ({
  records,
  goal,
  unit,
  extras,
  heightCm,
}) => {
  const alerts = useMemo<AlertBadge[]>(() => {
    const list: AlertBadge[] = [];
    if (records.length < 2) return list;

    const sorted = [...records].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
    const latest = sorted[sorted.length - 1];
    const minWeight = Math.min(...sorted.map((r) => r.weight));

    // 1. New All-Time Low
    if (latest.weight <= minWeight + 0.05) {
      list.push({
        id: 'atl',
        tone: 'emerald',
        icon: <Award size={15} />,
        text: `New All-Time Low: ${convertWeight(latest.weight, 'kg', unit).toFixed(1)} ${unit}!`,
      });
    }

    // 2. BMI Category Milestone Crossed
    const h2 = (heightCm / 100) * (heightCm / 100);
    const firstBmi = sorted[0].bmi || sorted[0].weight / h2;
    const currBmi = latest.bmi || latest.weight / h2;
    for (const thresh of [40, 35, 30, 25]) {
      if (firstBmi >= thresh && currBmi < thresh) {
        const label = thresh === 25 ? 'Normal BMI (<25)' : thresh === 30 ? 'Overweight (<30)' : `Below BMI ${thresh}`;
        list.push({
          id: `bmi-${thresh}`,
          tone: 'cyan',
          icon: <Sparkles size={15} />,
          text: `Milestone Unlocked: ${label}`,
        });
        break;
      }
    }

    // 3. 14-Day Plateau Detection
    const latestTs = new Date(latest.startTime).getTime();
    const targetKg = convertWeight(goal.targetWeight, goal.unit, 'kg');
    const rec14d = sorted.find((r) => latestTs - new Date(r.startTime).getTime() <= 16 * 86400000 && latestTs - new Date(r.startTime).getTime() >= 10 * 86400000);
    if (rec14d && latest.weight > targetKg + 1) {
      const weeks = Math.max(1, (latestTs - new Date(rec14d.startTime).getTime()) / (7 * 86400000));
      const rateKgWk = (rec14d.weight - latest.weight) / weeks;
      if (rateKgWk < 0.2) {
        list.push({
          id: 'plateau',
          tone: 'amber',
          icon: <AlertTriangle size={15} />,
          text: `14-Day Plateau Alert (${rateKgWk.toFixed(2)} kg/wk) — check Forecast & Velocity for reset timing`,
        });
      }
    }

    // 4. Upcoming GLP-1 Shot Due
    if (extras.shotLogs.length > 0) {
      const lastShot = [...extras.shotLogs].sort((a, b) => a.date.localeCompare(b.date)).pop()!;
      const nextTs = new Date(lastShot.date + 'T12:00:00').getTime() + (extras.medicationProfile.shotIntervalDays || 7) * 86400000;
      const daysLeft = Math.ceil((nextTs - Date.now()) / 86400000);
      if (daysLeft <= 1) {
        list.push({
          id: 'shot-due',
          tone: 'violet',
          icon: <Syringe size={15} />,
          text:
            daysLeft <= 0
              ? `${lastShot.medication.toUpperCase()} ${lastShot.doseMg} mg shot due today!`
              : `${lastShot.medication.toUpperCase()} ${lastShot.doseMg} mg shot due tomorrow`,
        });
      }
    }

    return list;
  }, [records, goal, unit, extras, heightCm]);

  if (alerts.length === 0) return null;

  const palette = {
    emerald: { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', color: '#10b981' },
    cyan: { bg: 'rgba(6,182,212,0.12)', border: 'rgba(6,182,212,0.3)', color: '#06b6d4' },
    amber: { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.35)', color: '#f59e0b' },
    violet: { bg: 'rgba(139,92,246,0.14)', border: 'rgba(139,92,246,0.35)', color: '#a855f7' },
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
      {alerts.map((a) => {
        const c = palette[a.tone];
        return (
          <div
            key={a.id}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 13px',
              borderRadius: '12px',
              background: c.bg,
              border: `1px solid ${c.border}`,
              color: c.color,
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            {a.icon}
            <span>{a.text}</span>
          </div>
        );
      })}
    </div>
  );
};
