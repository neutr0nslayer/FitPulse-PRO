import React, { useState } from 'react';
import { X, Plus, Scale, Dumbbell, Percent, Calendar, MessageSquare, Droplets } from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface AddRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddRecord: (record: WeightRecord) => void;
  unit: UnitSystem;
  defaultHeightCm?: number;
}

export const AddRecordModal: React.FC<AddRecordModalProps> = ({
  isOpen,
  onClose,
  onAddRecord,
  unit,
  defaultHeightCm = 178,
}) => {
  const [weight, setWeight] = useState<string>('');
  const [height, setHeight] = useState<string>(defaultHeightCm.toString());
  const [bodyFat, setBodyFat] = useState<string>('');
  const [muscleMass, setMuscleMass] = useState<string>('');
  const [totalBodyWater, setTotalBodyWater] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  
  const now = new Date();
  const defaultDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const [dateTime, setDateTime] = useState<string>(defaultDateStr);

  React.useEffect(() => {
    if (isOpen && defaultHeightCm) {
      setHeight(defaultHeightCm.toString());
    }
  }, [isOpen, defaultHeightCm]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wVal = parseFloat(weight);
    if (isNaN(wVal) || wVal <= 0) {
      alert('Please enter a valid weight.');
      return;
    }

    // Always convert to base storage unit 'kg'
    const weightKg = convertWeight(wVal, unit, 'kg');
    const heightCm = height ? parseFloat(height) : undefined;
    const fatVal = bodyFat ? parseFloat(bodyFat) : undefined;
    const muscleKg = muscleMass ? convertWeight(parseFloat(muscleMass), unit, 'kg') : undefined;
    const waterVal = totalBodyWater ? parseFloat(totalBodyWater) : undefined;

    let bmi: number | undefined = undefined;
    if (heightCm && heightCm > 0) {
      const heightMeters = heightCm / 100;
      bmi = parseFloat((weightKg / (heightMeters * heightMeters)).toFixed(1));
    }

    const formattedTime = dateTime.replace('T', ' ') + ':00.000';

    const newRec: WeightRecord = {
      id: `rec-user-${Date.now()}`,
      startTime: formattedTime,
      weight: parseFloat(weightKg.toFixed(1)),
      height: heightCm,
      bodyFat: fatVal,
      muscleMass: muscleKg,
      totalBodyWater: waterVal,
      comment: comment.trim() || undefined,
      bmi
    };

    onAddRecord(newRec);
    onClose();
    setWeight('');
    setComment('');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '520px', padding: '28px', borderRadius: '24px' }} onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={20} color="#10b981" /> Add New Weight Log
          </h2>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Date & Time */}
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Calendar size={14} color="#06b6d4" /> Date & Time
            </label>
            <input
              type="datetime-local"
              className="form-input"
              value={dateTime}
              onChange={e => setDateTime(e.target.value)}
              required
            />
          </div>

          {/* Weight & Height */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Scale size={14} color="#10b981" /> Weight ({unit}) *
              </label>
              <input
                type="number"
                step="0.1"
                placeholder={`e.g. ${unit === 'lbs' ? '327.8' : '148.7'}`}
                className="form-input"
                value={weight}
                onChange={e => setWeight(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                Height (cm)
              </label>
              <input
                type="number"
                step="0.5"
                placeholder="e.g. 178"
                className="form-input"
                value={height}
                onChange={e => setHeight(e.target.value)}
              />
            </div>
          </div>

          {/* Body Composition optional fields */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                <Percent size={12} color="#06b6d4" /> Body Fat %
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 24.5"
                className="form-input"
                value={bodyFat}
                onChange={e => setBodyFat(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                <Dumbbell size={12} color="#f59e0b" /> Muscle ({unit})
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 45.0"
                className="form-input"
                value={muscleMass}
                onChange={e => setMuscleMass(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                <Droplets size={12} color="#3b82f6" /> Water %
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 52.0"
                className="form-input"
                value={totalBodyWater}
                onChange={e => setTotalBodyWater(e.target.value)}
              />
            </div>
          </div>

          {/* Comment / Note */}
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <MessageSquare size={14} color="#8b5cf6" /> Notes / Comment
            </label>
            <input
              type="text"
              placeholder="e.g. Tirzepatide shot, fasting, morning weigh-in"
              className="form-input"
              value={comment}
              onChange={e => setComment(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Entry
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
