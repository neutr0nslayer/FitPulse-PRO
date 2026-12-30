import React from 'react';
import { Target, TrendingDown, TrendingUp, Calendar, Flag, Edit3, Award } from 'lucide-react';
import { GoalTarget, UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface GoalProgressCardProps {
  goal: GoalTarget;
  currentRecord?: WeightRecord;
  previousRecord?: WeightRecord;
  unit: UnitSystem;
  onEditGoal: () => void;
}

export const GoalProgressCard: React.FC<GoalProgressCardProps> = ({
  goal,
  currentRecord,
  previousRecord,
  unit,
  onEditGoal,
}) => {
  // Record weight is stored in kg
  const currentWeightConverted = currentRecord
    ? convertWeight(currentRecord.weight, 'kg', unit)
    : convertWeight(goal.startWeight, goal.unit, unit);

  const prevWeightConverted = previousRecord
    ? convertWeight(previousRecord.weight, 'kg', unit)
    : undefined;
  const weightDiff = prevWeightConverted !== undefined
    ? currentWeightConverted - prevWeightConverted
    : undefined;

  const daysUntilTarget = goal.targetDate
    ? Math.ceil((new Date(goal.targetDate + 'T12:00:00').getTime() - Date.now()) / 86400000)
    : null;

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
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>Target Goal Progress</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {isWeightLoss ? 'Weight Loss Trajectory' : 'Weight Gain Trajectory'}
            </p>
          </div>
        </div>

        <button className="btn-secondary" onClick={onEditGoal} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
          <Edit3 size={14} /> Edit Target
        </button>
      </div>

      {/* Main Stats Grid — 4 uniform tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', marginBottom: '22px' }}>
        
        {/* Start Weight */}
        <div className="neu-inset-sm kpi-tile">
          <div className="kpi-tile-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Flag size={13} color="var(--accent-violet)" /> Start Weight
          </div>
          <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
            {startWeightConverted.toFixed(1)} <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            From {goal.startDate}
          </div>
        </div>

        {/* Current Weight (with ± from prev log) */}
        <div className="neu-inset-sm kpi-tile">
          <div className="kpi-tile-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isWeightLoss ? <TrendingDown size={13} color="var(--accent)" /> : <TrendingUp size={13} color="var(--accent)" />} Current Weight
          </div>
          <div className="kpi-tile-value" style={{ color: 'var(--accent)' }}>
            {currentWeightConverted.toFixed(1)} <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
          <div
            className="kpi-tile-sub"
            style={{
              color: weightDiff !== undefined && weightDiff > 0 ? 'var(--accent-rose)' : 'var(--accent)',
              fontWeight: 600,
            }}
          >
            {weightDiff !== undefined
              ? `${weightDiff <= 0 ? '↓' : '↑'} ${weightDiff > 0 ? '+' : ''}${weightDiff.toFixed(1)} ${unit} prev | ${isWeightLoss ? '-' : '+'}${totalChangedWeight.toFixed(1)} total`
              : `${isWeightLoss ? '-' : '+'}${totalChangedWeight.toFixed(1)} ${unit} total`}
          </div>
        </div>

        {/* Target Weight */}
        <div className="neu-inset-sm kpi-tile">
          <div className="kpi-tile-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Target size={13} color="var(--accent-cyan)" /> Target Weight
          </div>
          <div className="kpi-tile-value" style={{ color: 'var(--accent-cyan)' }}>
            {targetWeightConverted.toFixed(1)} <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            {remainingWeight > 0 ? `${remainingWeight.toFixed(1)} ${unit} remaining` : 'Target Achieved!'}
          </div>
        </div>

        {/* Target Date */}
        <div className="neu-inset-sm kpi-tile">
          <div className="kpi-tile-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={13} color="var(--accent-amber)" /> Target Date
          </div>
          <div className="kpi-tile-value" style={{ color: 'var(--text-main)' }}>
            {goal.targetDate || 'Not set'}
          </div>
          <div className="kpi-tile-sub" style={{ color: 'var(--text-muted)' }}>
            {daysUntilTarget !== null
              ? daysUntilTarget > 0
                ? `${daysUntilTarget} days remaining`
                : 'Target date reached'
              : 'Set a target date'}
          </div>
        </div>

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

        <div className="neu-inset-sm" style={{
          height: '14px',
          width: '100%',
          borderRadius: '10px',
          overflow: 'hidden',
          padding: '2px',
        }}>
          <div style={{
            height: '100%',
            width: `${Math.min(100, Math.max(0, progressPercentage))}%`,
            background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent-cyan) 100%)',
            borderRadius: '8px',
            boxShadow: 'none',
            transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
          }} />
        </div>
      </div>

    </div>
  );
};
