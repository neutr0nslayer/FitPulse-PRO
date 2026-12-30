import React from 'react';
import { Scale, HeartPulse, Percent, Dumbbell, Droplets } from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface MetricStatCardsProps {
  latestRecord?: WeightRecord;
  previousRecord?: WeightRecord;
  unit: UnitSystem;
}

export const MetricStatCards: React.FC<MetricStatCardsProps> = ({
  latestRecord,
  previousRecord,
  unit,
}) => {
  if (!latestRecord) return null;

  // Base stored weight is in kg
  const currentWeight = convertWeight(latestRecord.weight, 'kg', unit);
  const prevWeight = previousRecord ? convertWeight(previousRecord.weight, 'kg', unit) : undefined;
  const weightDiff = prevWeight !== undefined ? currentWeight - prevWeight : undefined;

  const bmi = latestRecord.bmi;
  let bmiCategory = 'Normal';
  let bmiColor = '#10b981';

  if (bmi) {
    if (bmi < 18.5) {
      bmiCategory = 'Underweight';
      bmiColor = '#3b82f6';
    } else if (bmi < 25) {
      bmiCategory = 'Normal Weight';
      bmiColor = '#10b981';
    } else if (bmi < 30) {
      bmiCategory = 'Overweight';
      bmiColor = '#f59e0b';
    } else {
      bmiCategory = 'Obese';
      bmiColor = '#ef4444';
    }
  }

  const muscleVal = latestRecord.muscleMass || latestRecord.skeletalMuscleMass;
  const muscleConverted = muscleVal ? convertWeight(muscleVal, 'kg', unit) : undefined;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
      
      {/* Weight Card */}
      <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div className="kpi-tile-label">Current Weight</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {currentWeight.toFixed(1)} <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{unit}</span>
            </div>
          </div>
          <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.14)', color: 'var(--accent)', flexShrink: 0 }}>
            <Scale size={20} />
          </div>
        </div>
        <div className="kpi-tile-sub" style={{ color: weightDiff !== undefined && weightDiff <= 0 ? 'var(--accent)' : 'var(--accent-rose)', fontWeight: 600 }}>
          {weightDiff !== undefined
            ? (weightDiff <= 0 ? `↓ ${Math.abs(weightDiff).toFixed(1)} ${unit} since prev log` : `↑ +${weightDiff.toFixed(1)} ${unit} since prev log`)
            : 'Baseline entry'}
        </div>
      </div>

      {/* BMI Card */}
      <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div className="kpi-tile-label">BMI</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {bmi ? bmi.toFixed(1) : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.14)', color: 'var(--accent-violet)', flexShrink: 0 }}>
            <HeartPulse size={20} />
          </div>
        </div>
        <div className="kpi-tile-sub" style={{ color: bmi ? bmiColor : 'var(--text-muted)', fontWeight: 600 }}>
          {bmi ? bmiCategory : 'Add height to calculate'}
        </div>
      </div>

      {/* Body Fat % Card */}
      <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div className="kpi-tile-label">Body Fat</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {latestRecord.bodyFat ? `${latestRecord.bodyFat.toFixed(1)}%` : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.14)', color: 'var(--accent-cyan)', flexShrink: 0 }}>
            <Percent size={20} />
          </div>
        </div>
        <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
          {latestRecord.bodyFatMass ? `Fat Mass: ${convertWeight(latestRecord.bodyFatMass, 'kg', unit).toFixed(1)} ${unit}` : 'No body fat logged'}
        </div>
      </div>

      {/* Muscle Mass Card */}
      <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div className="kpi-tile-label">Muscle Mass</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {muscleConverted ? `${muscleConverted.toFixed(1)} ${unit}` : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.14)', color: 'var(--accent-amber)', flexShrink: 0 }}>
            <Dumbbell size={20} />
          </div>
        </div>
        {latestRecord.skeletalMuscleMass && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            Skeletal: {convertWeight(latestRecord.skeletalMuscleMass, 'kg', unit).toFixed(1)} {unit}
          </div>
        )}
      </div>

      {/* Water Weight Card */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL BODY WATER</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              {latestRecord.totalBodyWater ? `${latestRecord.totalBodyWater.toFixed(1)}%` : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '10px', borderRadius: '14px', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
            <Droplets size={22} />
          </div>
        </div>
        {latestRecord.basalMetabolicRate && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            BMR: {latestRecord.basalMetabolicRate} kcal
          </div>
        )}
      </div>

    </div>
  );
};
