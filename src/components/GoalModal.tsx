import React, { useState } from 'react';
import { X, Target, Flag, Calendar } from 'lucide-react';
import { GoalTarget, UnitSystem } from '../types/health';
import { convertWeight } from '../utils/storage';

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentGoal: GoalTarget;
  onSaveGoal: (newGoal: GoalTarget) => void;
  activeUnit: UnitSystem;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  onClose,
  currentGoal,
  onSaveGoal,
  activeUnit,
}) => {
  const initialStart = convertWeight(currentGoal.startWeight, currentGoal.unit, activeUnit);
  const initialTarget = convertWeight(currentGoal.targetWeight, currentGoal.unit, activeUnit);

  const [startWeight, setStartWeight] = useState<string>(initialStart.toString());
  const [targetWeight, setTargetWeight] = useState<string>(initialTarget.toString());
  const [startDate, setStartDate] = useState<string>(currentGoal.startDate || '2026-03-01');
  const [targetDate, setTargetDate] = useState<string>(currentGoal.targetDate || '2026-10-31');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startVal = parseFloat(startWeight);
    const targetVal = parseFloat(targetWeight);

    if (isNaN(startVal) || startVal <= 0 || isNaN(targetVal) || targetVal <= 0) {
      alert('Please enter valid starting and target weights.');
      return;
    }

    const updatedGoal: GoalTarget = {
      startWeight: startVal,
      targetWeight: targetVal,
      startDate,
      targetDate: targetDate || undefined,
      unit: activeUnit,
    };

    onSaveGoal(updatedGoal);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '460px', padding: '28px', borderRadius: '24px' }} onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={20} color="#06b6d4" /> Set Target Weight Goal
          </h2>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Flag size={14} color="#8b5cf6" /> Starting Weight ({activeUnit})
              </label>
              <input
                type="number"
                step="0.1"
                className="form-input"
                value={startWeight}
                onChange={e => setStartWeight(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Target size={14} color="#06b6d4" /> Target Weight ({activeUnit})
              </label>
              <input
                type="number"
                step="0.1"
                className="form-input"
                value={targetWeight}
                onChange={e => setTargetWeight(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Calendar size={14} color="#10b981" /> Goal Start Date
              </label>
              <input
                type="date"
                className="form-input"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Calendar size={14} color="#f59e0b" /> Target Date (Optional)
              </label>
              <input
                type="date"
                className="form-input"
                value={targetDate}
                onChange={e => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Goal
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
