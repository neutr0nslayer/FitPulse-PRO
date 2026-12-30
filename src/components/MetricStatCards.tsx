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
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
      
      {/* Weight Card */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>CURRENT WEIGHT</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              {currentWeight.toFixed(1)} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{unit}</span>
            </div>
          </div>
          <div style={{ padding: '10px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            <Scale size={22} />
          </div>
        </div>
        {weightDiff !== undefined && (
          <div style={{ fontSize: '0.78rem', color: weightDiff <= 0 ? '#10b981' : '#f43f5e', fontWeight: 600 }}>
            {weightDiff <= 0 ? `↓ ${Math.abs(weightDiff).toFixed(1)} ${unit}` : `↑ +${weightDiff.toFixed(1)} ${unit}`} since prev log
          </div>
        )}
      </div>

      {/* BMI Card */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>BMI (BODY MASS INDEX)</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              {bmi ? bmi.toFixed(1) : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '10px', borderRadius: '14px', background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6' }}>
            <HeartPulse size={22} />
          </div>
        </div>
        {bmi && (
          <div style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, background: `${bmiColor}22`, color: bmiColor }}>
            {bmiCategory}
          </div>
        )}
      </div>

      {/* Body Fat % Card */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>BODY FAT PERCENTAGE</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              {latestRecord.bodyFat ? `${latestRecord.bodyFat.toFixed(1)}%` : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '10px', borderRadius: '14px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
            <Percent size={22} />
          </div>
        </div>
        {latestRecord.bodyFatMass && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            Fat Mass: {convertWeight(latestRecord.bodyFatMass, 'kg', unit).toFixed(1)} {unit}
          </div>
        )}
      </div>

      {/* Muscle Mass Card */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>MUSCLE MASS</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
              {muscleConverted ? `${muscleConverted.toFixed(1)} ${unit}` : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '10px', borderRadius: '14px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
            <Dumbbell size={22} />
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
