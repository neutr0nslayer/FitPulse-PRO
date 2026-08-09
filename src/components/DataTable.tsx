import React, { useState } from 'react';
import { Search, Trash2, Table, Tag } from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface DataTableProps {
  records: WeightRecord[];
  unit: UnitSystem;
  onDeleteRecord: (id: string) => void;
}

export const DataTable: React.FC<DataTableProps> = ({ records, unit, onDeleteRecord }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const sortedRecords = [...records].reverse(); // newest first

  const filteredRecords = sortedRecords.filter(r => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const wVal = convertWeight(r.weight, 'kg', unit).toFixed(1);
    return (
      r.startTime.toLowerCase().includes(term) ||
      (r.comment && r.comment.toLowerCase().includes(term)) ||
      wVal.includes(term)
    );
  });

  return (
    <div className="glass-card" style={{ padding: '24px' }}>
      
      {/* Table Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
            <Table size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fff' }}>Health Log History</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{records.length} logged entries</p>
          </div>
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative', width: '240px' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search date, notes..."
            className="form-input"
            style={{ paddingLeft: '36px', height: '38px', fontSize: '0.85rem' }}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table Content */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Date & Time</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Weight ({unit})</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>BMI</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Body Fat %</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Muscle ({unit})</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Notes / Comment</th>
              <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length > 0 ? (
              filteredRecords.map((r, idx) => {
                // Base weight is stored in kg, convert to active unit (kg -> kg gives 148.7 kg!)
                const wConverted = convertWeight(r.weight, 'kg', unit);
                const muscleConverted = r.muscleMass ? convertWeight(r.muscleMass, 'kg', unit) : undefined;
                return (
                  <tr
                    key={r.id || idx}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                      transition: 'background 0.2s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '12px 14px', color: '#fff', fontWeight: 500 }}>
                      {r.startTime}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#10b981' }}>
                      {wConverted.toFixed(1)} {unit}
                    </td>
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>
                      {r.bmi ? r.bmi.toFixed(1) : '-'}
                    </td>
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>
                      {r.bodyFat ? `${r.bodyFat.toFixed(1)}%` : '-'}
                    </td>
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>
                      {muscleConverted ? `${muscleConverted.toFixed(1)} ${unit}` : '-'}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {r.comment ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'rgba(245, 158, 11, 0.15)',
                          color: '#f59e0b',
                          fontSize: '0.78rem',
                          fontWeight: 500
                        }}>
                          <Tag size={12} /> {r.comment}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button
                        onClick={() => {
                          if (confirm(`Delete record from ${r.startTime}?`)) {
                            onDeleteRecord(r.id);
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#ef4444',
                          cursor: 'pointer',
                          padding: '4px',
                          borderRadius: '6px',
                          opacity: 0.8,
                          transition: 'opacity 0.2s'
                        }}
                        title="Delete Record"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                  No matching health records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};
