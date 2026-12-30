import React, { useState } from 'react';
import { ChartOptions } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';
import { HeartPulse, Layers } from 'lucide-react';

interface AnalyticsChartsProps {
  records: WeightRecord[];
  unit: UnitSystem;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ records, unit }) => {
  const [activeTab, setActiveTab] = useState<'bmi' | 'composition'>('bmi');

  const labels = records.map(r => {
    const d = new Date(r.startTime);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  });

  // BMI Data
  const bmiData = records.map(r => r.bmi || null);

  // Composition Data
  const bodyFatData = records.map(r => r.bodyFat || null);
  const muscleData = records.map(r => (r.muscleMass ? convertWeight(r.muscleMass, 'kg', unit) : null));
  const waterData = records.map(r => r.totalBodyWater || null);

  const bmiChartData = {
    labels,
    datasets: [
      {
        label: 'BMI',
        data: bmiData,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.15)',
        tension: 0.3,
        borderWidth: 3,
        pointRadius: 4,
        fill: true,
      },
      {
        label: 'Overweight Threshold (25.0)',
        data: new Array(records.length).fill(25.0),
        borderColor: 'rgba(245, 158, 11, 0.6)',
        borderDash: [4, 4],
        borderWidth: 1.5,
        pointRadius: 0,
        fill: false,
      },
      {
        label: 'Normal Threshold (18.5)',
        data: new Array(records.length).fill(18.5),
        borderColor: 'rgba(16, 185, 129, 0.6)',
        borderDash: [4, 4],
        borderWidth: 1.5,
        pointRadius: 0,
        fill: false,
      }
    ]
  };

  const compositionChartData = {
    labels,
    datasets: [
      {
        label: 'Body Fat (%)',
        data: bodyFatData,
        borderColor: '#06b6d4',
        backgroundColor: 'transparent',
        tension: 0.3,
        borderWidth: 2.5,
        pointRadius: 4,
      },
      {
        label: `Muscle Mass (${unit})`,
        data: muscleData,
        borderColor: '#f59e0b',
        backgroundColor: 'transparent',
        tension: 0.3,
        borderWidth: 2.5,
        pointRadius: 4,
      },
      {
        label: 'Total Body Water (%)',
        data: waterData,
        borderColor: '#3b82f6',
        backgroundColor: 'transparent',
        tension: 0.3,
        borderWidth: 2.5,
        pointRadius: 4,
      }
    ]
  };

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
        cornerRadius: 12
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#6F8C7E', font: { family: 'Plus Jakarta Sans', size: 11 } }
      },
      y: {
        grid: { color: 'rgba(111, 140, 126, 0.16)' },
        ticks: { color: '#6F8C7E', font: { family: 'Plus Jakarta Sans', size: 11 } }
      }
    }
  };

  return (
    <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
      
      {/* Header with View Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6' }}>
            {activeTab === 'bmi' ? <HeartPulse size={20} /> : <Layers size={20} />}
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>Detailed Health Analytics</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>BMI & Body composition breakdown trends</p>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="pill-selector">
          <button
            className={`pill-btn ${activeTab === 'bmi' ? 'active' : ''}`}
            onClick={() => setActiveTab('bmi')}
          >
            BMI History
          </button>
          <button
            className={`pill-btn ${activeTab === 'composition' ? 'active' : ''}`}
            onClick={() => setActiveTab('composition')}
          >
            Body Composition
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div style={{ height: '320px', width: '100%' }}>
        {activeTab === 'bmi' ? (
          <Line data={bmiChartData} options={chartOptions} />
        ) : (
          <Line data={compositionChartData} options={chartOptions} />
        )}
      </div>

    </div>
  );
};
