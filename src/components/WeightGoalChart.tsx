import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { GoalTarget, TimeFilter, UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';
import { LineChart, HeartPulse, Scale, Layers } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type ChartDisplayMode = 'weight' | 'bmi' | 'both';

interface WeightGoalChartProps {
  records: WeightRecord[];
  goal: GoalTarget;
  unit: UnitSystem;
}

export const WeightGoalChart: React.FC<WeightGoalChartProps> = ({ records, goal, unit }) => {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('ALL');
  const [displayMode, setDisplayMode] = useState<ChartDisplayMode>('both');

  const filteredRecords = useMemo(() => {
    if (records.length === 0) return [];
    if (timeFilter === 'ALL') return records;

    const latestDate = new Date(records[records.length - 1].startTime);
    const cutoffDate = new Date(latestDate);

    if (timeFilter === '1D') {
      cutoffDate.setDate(latestDate.getDate() - 1);
    } else if (timeFilter === '1W') {
      cutoffDate.setDate(latestDate.getDate() - 7);
    } else if (timeFilter === '1M') {
      cutoffDate.setMonth(latestDate.getMonth() - 1);
    } else if (timeFilter === '1Y') {
      cutoffDate.setFullYear(latestDate.getFullYear() - 1);
    }

    return records.filter(r => new Date(r.startTime) >= cutoffDate);
  }, [records, timeFilter]);

  const targetWeightConverted = convertWeight(goal.targetWeight, goal.unit, unit);
  const startWeightConverted = convertWeight(goal.startWeight, goal.unit, unit);

  const labels = filteredRecords.map(r => {
    const d = new Date(r.startTime);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  const weightData = filteredRecords.map(r => convertWeight(r.weight, 'kg', unit));
  const bmiData = filteredRecords.map(r => r.bmi || null);

  const datasets: any[] = [];

  const showWeight = displayMode === 'weight' || displayMode === 'both';
  const showBmi = displayMode === 'bmi' || displayMode === 'both';

  // Weight Dataset
  if (showWeight) {
    datasets.push({
      label: `Weight (${unit})`,
      data: weightData,
      borderColor: '#10b981',
      backgroundColor: (context: any) => {
        const ctx = context.chart.ctx;
        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
        gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
        return gradient;
      },
      fill: true,
      tension: 0.35,
      borderWidth: 3,
      yAxisID: displayMode === 'both' ? 'yWeight' : 'yPrimary',
      pointRadius: (ctx: any) => {
        const idx = ctx.dataIndex;
        return filteredRecords[idx]?.comment ? 6 : 4;
      },
      pointHoverRadius: 8,
      pointBackgroundColor: (ctx: any) => {
        const idx = ctx.dataIndex;
        return filteredRecords[idx]?.comment ? '#f59e0b' : '#10b981';
      },
      pointBorderColor: '#090d16',
      pointBorderWidth: 2,
    });

    // Reference lines for target and start weight
    datasets.push(
      {
        label: `Target Weight (${targetWeightConverted.toFixed(1)} ${unit})`,
        data: new Array(filteredRecords.length).fill(targetWeightConverted),
        borderColor: '#06b6d4',
        borderDash: [6, 6],
        borderWidth: 2,
        fill: false,
        yAxisID: displayMode === 'both' ? 'yWeight' : 'yPrimary',
        pointRadius: 0,
      },
      {
        label: `Starting Weight (${startWeightConverted.toFixed(1)} ${unit})`,
        data: new Array(filteredRecords.length).fill(startWeightConverted),
        borderColor: 'rgba(245, 158, 11, 0.6)',
        borderDash: [3, 3],
        borderWidth: 1.5,
        fill: false,
        yAxisID: displayMode === 'both' ? 'yWeight' : 'yPrimary',
        pointRadius: 0,
      }
    );
  }

  // BMI Dataset
  if (showBmi) {
    datasets.push({
      label: showWeight ? 'Superimposed BMI' : 'BMI History',
      data: bmiData,
      borderColor: '#8b5cf6',
      backgroundColor: showWeight ? 'transparent' : 'rgba(139, 92, 246, 0.15)',
      fill: !showWeight,
      borderWidth: 3,
      tension: 0.35,
      yAxisID: displayMode === 'both' ? 'yBmi' : 'yPrimary',
      pointRadius: 4,
      pointHoverRadius: 7,
      pointBackgroundColor: '#8b5cf6',
      pointBorderColor: '#090d16',
      pointBorderWidth: 2,
    });
  }

  const chartData = { labels, datasets };

  const scalesConfig: any = {
    x: {
      grid: { color: 'rgba(111, 140, 126, 0.16)' },
      ticks: { color: '#6F8C7E', font: { family: 'Plus Jakarta Sans', size: 11 }, maxTicksLimit: 10 }
    }
  };

  if (displayMode === 'both') {
    scalesConfig.yWeight = {
      type: 'linear',
      display: true,
      position: 'left',
      title: {
        display: true,
        text: `Weight (${unit})`,
        color: '#10b981',
        font: { family: 'Outfit', size: 12, weight: 'bold' }
      },
      grid: { color: 'rgba(111, 140, 126, 0.16)' },
      ticks: { color: '#6F8C7E', font: { family: 'Plus Jakarta Sans', size: 11 } }
    };
    scalesConfig.yBmi = {
      type: 'linear',
      display: true,
      position: 'right',
      title: {
        display: true,
        text: 'BMI',
        color: '#8b5cf6',
        font: { family: 'Outfit', size: 12, weight: 'bold' }
      },
      grid: { drawOnChartArea: false },
      ticks: { color: '#8b5cf6', font: { family: 'Plus Jakarta Sans', size: 11 } }
    };
  } else {
    scalesConfig.yPrimary = {
      type: 'linear',
      display: true,
      position: 'left',
      title: {
        display: true,
        text: displayMode === 'weight' ? `Weight (${unit})` : 'BMI',
        color: displayMode === 'weight' ? '#10b981' : '#8b5cf6',
        font: { family: 'Outfit', size: 12, weight: 'bold' }
      },
      grid: { color: 'rgba(111, 140, 126, 0.16)' },
      ticks: { color: '#6F8C7E', font: { family: 'Plus Jakarta Sans', size: 11 } }
    };
  }

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          color: '#6F8C7E',
          font: { family: 'Outfit', size: 12 },
          usePointStyle: true,
          padding: 16
        }
      },
      tooltip: {
        backgroundColor: 'rgba(18, 26, 43, 0.95)',
        titleColor: '#ffffff',
        bodyColor: '#e5e7eb',
        borderColor: 'rgba(255, 255, 255, 0.15)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        callbacks: {
          label: (context) => {
            const rawVal = context.raw as number;
            if (!rawVal) return '';
            if (context.dataset.label?.includes('BMI')) {
              return ` BMI: ${rawVal.toFixed(1)}`;
            }
            return ` ${context.dataset.label?.split('(')[0]}: ${rawVal.toFixed(1)} ${unit}`;
          },
          afterBody: (tooltipItems) => {
            const idx = tooltipItems[0]?.dataIndex;
            if (idx !== undefined && filteredRecords[idx]?.comment) {
              return [`Note: ${filteredRecords[idx].comment}`];
            }
            return [];
          }
        }
      }
    },
    scales: scalesConfig
  };

  return (
    <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
      
      {/* Chart Control Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            <LineChart size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
              {displayMode === 'weight' ? `Weight Trajectory (${unit})` : displayMode === 'bmi' ? 'BMI History' : 'Superimposed Weight & BMI Graph'}
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Interactive graph with target benchmark lines & time range selector
            </p>
          </div>
        </div>

        {/* Display Mode Pills & Time Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          
          {/* Option selector: Weight Only, BMI Only, Both */}
          <div className="pill-selector">
            <button
              className={`pill-btn ${displayMode === 'weight' ? 'active' : ''}`}
              onClick={() => setDisplayMode('weight')}
            >
              <Scale size={13} style={{ display: 'inline', marginRight: '4px' }} /> Weight
            </button>
            <button
              className={`pill-btn ${displayMode === 'bmi' ? 'active' : ''}`}
              onClick={() => setDisplayMode('bmi')}
            >
              <HeartPulse size={13} style={{ display: 'inline', marginRight: '4px' }} /> BMI
            </button>
            <button
              className={`pill-btn ${displayMode === 'both' ? 'active' : ''}`}
              onClick={() => setDisplayMode('both')}
            >
              <Layers size={13} style={{ display: 'inline', marginRight: '4px' }} /> Both
            </button>
          </div>

          {/* Time Filter Pills */}
          <div className="pill-selector">
            {(['1D', '1W', '1M', '1Y', 'ALL'] as TimeFilter[]).map((tf) => (
              <button
                key={tf}
                className={`pill-btn ${timeFilter === tf ? 'active' : ''}`}
                onClick={() => setTimeFilter(tf)}
              >
                {tf === '1D' ? 'Day' : tf === '1W' ? 'Week' : tf === '1M' ? 'Month' : tf === '1Y' ? 'Year' : 'All'}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Chart Canvas */}
      <div style={{ height: '380px', width: '100%', position: 'relative' }}>
        {filteredRecords.length > 0 ? (
          <Line data={chartData} options={chartOptions} />
        ) : (
          <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            No records in selected timeframe.
          </div>
        )}
      </div>

    </div>
  );
};
