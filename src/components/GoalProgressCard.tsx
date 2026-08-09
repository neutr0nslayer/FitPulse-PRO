import React from 'react';
import { Target, TrendingDown, TrendingUp, Calendar, Flag, Edit3, Award } from 'lucide-react';
import { GoalTarget, UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface GoalProgressCardProps {
  goal: GoalTarget;
  currentRecord?: WeightRecord;
  unit: UnitSystem;
  onEditGoal: () => void;
}

export const GoalProgressCard: React.FC<GoalProgressCardProps> = ({
  goal,
  currentRecord,
  unit,
  onEditGoal,
}) => {
  // Record weight is stored in kg
  const currentWeightConverted = currentRecord
    ? convertWeight(currentRecord.weight, 'kg', unit)
    : convertWeight(goal.startWeight, goal.unit, unit);

  const startWeightConverted = convertWeight(goal.startWeight, goal.unit, unit);
  const targetWeightConverted = convertWeight(goal.targetWeight, goal.unit, unit);

  const isWeightLoss = startWeightConverted >= targetWeightConverted;

  const totalGoalDistance = Math.abs(startWeightConverted - targetWeightConverted);
  const currentProgressDistance = isWeightLoss
    ? startWeightConverted - currentWeightConverted
    : currentWeightConverted - startWeightConverted;

  let progressPercentage = 0;
  if (totalGoalDistance > 0) {
    progressPercentage = Math.min(100, Math.max(0, (currentProgressDistance / totalGoalDistance) * 100));
  } else if (currentWeightConverted === targetWeightConverted) {
    progressPercentage = 100;
  }

  const remainingWeight = isWeightLoss
    ? Math.max(0, currentWeightConverted - targetWeightConverted)
    : Math.max(0, targetWeightConverted - currentWeightConverted);

  const totalChangedWeight = Math.abs(currentWeightConverted - startWeightConverted);

  const isGoalAchieved = progressPercentage >= 100;

  return (
    <div className="glass-card" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background Ambient Glow */}
      <div style={{
        position: 'absolute',
        top: '-40px',
        right: '-40px',
        width: '180px',
        height: '180px',
        background: isGoalAchieved
          ? 'radial-gradient(circle, rgba(16,185,129,0.25) 0%, transparent 70%)'
          : 'radial-gradient(circle, rgba(6,182,212,0.2) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      {/* Header Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            padding: '8px',
            borderRadius: '12px',
            background: 'rgba(6, 182, 212, 0.15)',
            color: '#06b6d4'
          }}>
            <Target size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>Target Goal Progress</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {isWeightLoss ? 'Weight Loss Trajectory' : 'Weight Gain Trajectory'}
            </p>
          </div>
        </div>

        <button className="btn-secondary" onClick={onEditGoal} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
          <Edit3 size={14} /> Edit Target
        </button>
      </div>

      {/* Main Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        
        {/* Start Weight */}
        <div style={{ background: 'rgba(0,0,0,0.25)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: '4px' }}>
            <Flag size={14} color="#8b5cf6" /> Start Weight
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff' }}>
            {startWeightConverted.toFixed(1)} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', marginTop: '2px' }}>
            From {goal.startDate}
          </div>
        </div>

        {/* Current Weight */}
        <div style={{ background: 'rgba(0,0,0,0.25)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: '4px' }}>
            {isWeightLoss ? <TrendingDown size={14} color="#10b981" /> : <TrendingUp size={14} color="#10b981" />} Current Weight
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#10b981' }}>
            {currentWeightConverted.toFixed(1)} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', marginTop: '2px' }}>
            {isWeightLoss ? `-${totalChangedWeight.toFixed(1)} ${unit} total` : `+${totalChangedWeight.toFixed(1)} ${unit} total`}
          </div>
        </div>

        {/* Target Weight */}
        <div style={{ background: 'rgba(0,0,0,0.25)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: '4px' }}>
            <Target size={14} color="#06b6d4" /> Target Weight
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#06b6d4' }}>
            {targetWeightConverted.toFixed(1)} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', marginTop: '2px' }}>
            {remainingWeight > 0 ? `${remainingWeight.toFixed(1)} ${unit} remaining` : 'Target Achieved!'}
          </div>
        </div>

        {/* Target Date */}
        {goal.targetDate && (
          <div style={{ background: 'rgba(0,0,0,0.25)', padding: '12px 16px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: '4px' }}>
              <Calendar size={14} color="#f59e0b" /> Target Date
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff', marginTop: '2px' }}>
              {goal.targetDate}
            </div>
          </div>
        )}

      </div>

      {/* Progress Bar & Percentage */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isGoalAchieved && <Award size={16} color="#10b981" />} Goal Achieved Percentage
          </span>
          <span style={{ fontSize: '1.2rem', fontWeight: 800, color: '#10b981', fontFamily: 'var(--font-primary)' }}>
            {progressPercentage.toFixed(1)}%
          </span>
        </div>

        <div style={{
          height: '14px',
          width: '100%',
          background: 'rgba(0, 0, 0, 0.4)',
          borderRadius: '10px',
          overflow: 'hidden',
          padding: '2px',
          border: '1px solid rgba(255,255,255,0.08)'
        }}>
          <div style={{
            height: '100%',
            width: `${Math.min(100, Math.max(0, progressPercentage))}%`,
            background: 'linear-gradient(90deg, #10b981 0%, #06b6d4 100%)',
            borderRadius: '8px',
            boxShadow: '0 0 12px rgba(16, 185, 129, 0.5)',
            transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
          }} />
        </div>
      </div>

    </div>
  );
};
