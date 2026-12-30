import React from 'react';
import { HeartPulse, Percent, Dumbbell, Droplets } from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface MetricStatCardsProps {
  latestRecord?: WeightRecord;
  previousRecord?: WeightRecord;
  unit: UnitSystem;
}

export const MetricStatCards: React.FC<MetricStatCardsProps> = ({
  latestRecord,
  unit,
}) => {
  if (!latestRecord) return null;

  const bmi = latestRecord.bmi;
  let bmiCategory = 'Normal';
  let bmiColor = 'var(--accent)';

  if (bmi) {
    if (bmi < 18.5) {
      bmiCategory = 'Underweight';
      bmiColor = '#3b82f6';
    } else if (bmi < 25) {
      bmiCategory = 'Normal Weight';
      bmiColor = 'var(--accent)';
    } else if (bmi < 30) {
      bmiCategory = 'Overweight';
      bmiColor = 'var(--accent-cyan)';
    } else if (bmi < 35) {
      bmiCategory = 'Class I Obesity • Moderate Risk';
      bmiColor = 'var(--accent-amber)';
    } else if (bmi < 40) {
      bmiCategory = 'Class II Obesity • High Risk';
      bmiColor = '#f97316';
    } else {
      bmiCategory = 'Class III Obesity • Very High Risk';
      bmiColor = 'var(--accent-rose)';
    }
  }

  const muscleVal = latestRecord.muscleMass || latestRecord.skeletalMuscleMass;
  const muscleConverted = muscleVal ? convertWeight(muscleVal, 'kg', unit) : undefined;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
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
        <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
          {latestRecord.skeletalMuscleMass
            ? `Skeletal: ${convertWeight(latestRecord.skeletalMuscleMass, 'kg', unit).toFixed(1)} ${unit}`
            : 'No muscle mass logged'}
        </div>
      </div>

      {/* Total Body Water Card */}
      <div className="glass-card kpi-tile" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div className="kpi-tile-label">Total Body Water</div>
            <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
              {latestRecord.totalBodyWater ? `${latestRecord.totalBodyWater.toFixed(1)}%` : 'N/A'}
            </div>
          </div>
          <div style={{ padding: '9px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.14)', color: '#60a5fa', flexShrink: 0 }}>
            <Droplets size={20} />
          </div>
        </div>
        <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
          {latestRecord.basalMetabolicRate ? `BMR: ${latestRecord.basalMetabolicRate} kcal` : 'No hydration logged'}
        </div>
      </div>
    </div>
  );
};
