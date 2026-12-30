import React, { useMemo, useState } from 'react';
import { Search, Trash2, Table, Tag, Download, ChevronLeft, ChevronRight, Award, Calendar } from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { convertWeight } from '../utils/storage';

interface DataTableProps {
  records: WeightRecord[];
  unit: UnitSystem;
  onDeleteRecord: (id: string) => void;
  viewMode?: 'log' | 'milestones';
}

const PAGE_SIZE = 20;

export const DataTable: React.FC<DataTableProps> = ({
  records,
  unit,
  onDeleteRecord,
  viewMode = 'log',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [records]
  );

  const filteredRecords = useMemo(() => {
    return sortedRecords.filter((r) => {
      const dateOnly = r.startTime.slice(0, 10);
      if (dateFrom && dateOnly < dateFrom) return false;
      if (dateTo && dateOnly > dateTo) return false;
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const wVal = convertWeight(r.weight, 'kg', unit).toFixed(1);
      return (
        r.startTime.toLowerCase().includes(term) ||
        (r.comment && r.comment.toLowerCase().includes(term)) ||
        wVal.includes(term)
      );
    });
  }, [sortedRecords, searchTerm, dateFrom, dateTo, unit]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRecords = filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportFiltered = () => {
    if (filteredRecords.length === 0) return;
    const headers = ['start_time', 'weight', 'height', 'body_fat', 'muscle_mass', 'total_body_water', 'comment'];
    const rows = filteredRecords.map((r) => [
      r.startTime,
      r.weight,
      r.height || '',
      r.bodyFat || '',
      r.muscleMass || '',
      r.totalBodyWater || '',
      `"${(r.comment || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitpulse_history_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (viewMode === 'milestones') {
    const asc = [...records].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    const minRec = asc.reduce<WeightRecord | null>((m, r) => (!m || r.weight < m.weight ? r : m), null);
    const maxRec = asc.reduce<WeightRecord | null>((m, r) => (!m || r.weight > m.weight ? r : m), null);
    const noteRecs = asc.filter((r) => r.comment && r.comment.trim().length > 0).reverse();

    return (
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
          <div className="neu-inset-sm" style={{ padding: '8px', color: 'var(--accent)' }}>
            <Award size={19} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Weight Summary &amp; Logged Milestones</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              All-time highs, lows, and annotated weigh-ins across {records.length} entries
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px', marginBottom: '22px' }}>
          <div className="neu-inset-sm" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Lowest Recorded</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--accent)', marginTop: '4px' }}>
              {minRec ? `${convertWeight(minRec.weight, 'kg', unit).toFixed(1)} ${unit}` : '—'}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>{minRec ? minRec.startTime.slice(0, 10) : ''}</div>
          </div>
          <div className="neu-inset-sm" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Highest Recorded</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
              {maxRec ? `${convertWeight(maxRec.weight, 'kg', unit).toFixed(1)} ${unit}` : '—'}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>{maxRec ? maxRec.startTime.slice(0, 10) : ''}</div>
          </div>
          <div className="neu-inset-sm" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Annotated Entries</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--accent-amber)', marginTop: '4px' }}>
              {noteRecs.length}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>Weigh-ins with notes</div>
          </div>
        </div>

        <div className="sticky-table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
            <thead>
              <tr>
                <th style={{ padding: '11px 14px', fontWeight: 600 }}>Date</th>
                <th style={{ padding: '11px 14px', fontWeight: 600 }}>Weight ({unit})</th>
                <th style={{ padding: '11px 14px', fontWeight: 600 }}>BMI</th>
                <th style={{ padding: '11px 14px', fontWeight: 600 }}>Milestone / Note</th>
              </tr>
            </thead>
            <tbody>
              {noteRecs.length > 0 ? (
                noteRecs.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '11px 14px', fontWeight: 600 }}>{r.startTime.slice(0, 10)}</td>
                    <td style={{ padding: '11px 14px', fontWeight: 700, color: 'var(--accent)' }}>
                      {convertWeight(r.weight, 'kg', unit).toFixed(1)} {unit}
                    </td>
                    <td style={{ padding: '11px 14px', color: 'var(--text-muted)' }}>{r.bmi ? r.bmi.toFixed(1) : '—'}</td>
                    <td style={{ padding: '11px 14px', color: 'var(--text-main)' }}>{r.comment}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                    No annotated weigh-ins yet. Add notes when logging weights to highlight milestones here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card" style={{ padding: '24px' }}>
      {/* Header & Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="neu-inset-sm" style={{ padding: '8px', color: 'var(--accent)' }}>
            <Table size={19} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Health Log History</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Showing {filteredRecords.length} of {records.length} logged entries
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '210px' }}>
            <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search date, weight, notes..."
              className="form-input"
              style={{ paddingLeft: '34px', height: '36px', fontSize: '0.82rem' }}
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            />
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={14} color="var(--text-muted)" />
            <input
              type="date"
              className="form-input"
              style={{ width: '136px', height: '36px', fontSize: '0.78rem', padding: '6px 10px' }}
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              title="From date"
            />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>to</span>
            <input
              type="date"
              className="form-input"
              style={{ width: '136px', height: '36px', fontSize: '0.78rem', padding: '6px 10px' }}
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              title="To date"
            />
          </div>

          <button type="button" className="btn-secondary" onClick={handleExportFiltered} style={{ height: '36px', fontSize: '0.8rem' }}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Sticky Header Table */}
      <div className="sticky-table-wrap">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
          <thead>
            <tr>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Date &amp; Time</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Weight ({unit})</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>BMI</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Body Fat %</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Muscle ({unit})</th>
              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Notes</th>
              <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageRecords.length > 0 ? (
              pageRecords.map((r, idx) => {
                const wConverted = convertWeight(r.weight, 'kg', unit);
                const muscleConverted = r.muscleMass ? convertWeight(r.muscleMass, 'kg', unit) : undefined;
                return (
                  <tr
                    key={r.id || idx}
                    style={{ borderBottom: '1px solid var(--border-subtle)', transition: 'background 0.15s' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--row-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '11px 14px', color: 'var(--text-main)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {r.startTime.slice(0, 16)}
                    </td>
                    <td style={{ padding: '11px 14px', fontWeight: 700, color: 'var(--accent)', whiteSpace: 'nowrap' }}>
                      {wConverted.toFixed(1)} {unit}
                    </td>
                    <td style={{ padding: '11px 14px', color: 'var(--text-muted)' }}>
                      {r.bmi ? r.bmi.toFixed(1) : '—'}
                    </td>
                    <td style={{ padding: '11px 14px', color: 'var(--text-muted)' }}>
                      {r.bodyFat ? `${r.bodyFat.toFixed(1)}%` : '—'}
                    </td>
                    <td style={{ padding: '11px 14px', color: 'var(--text-muted)' }}>
                      {muscleConverted ? `${muscleConverted.toFixed(1)} ${unit}` : '—'}
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      {r.comment ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                          }}
                        >
                          <Tag size={11} /> {r.comment}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)' }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete record from ${r.startTime.slice(0, 16)}?`)) {
                            onDeleteRecord(r.id);
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--accent-rose)',
                          cursor: 'pointer',
                          padding: '5px',
                          borderRadius: '6px',
                        }}
                        title="Delete Record"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                  No matching health records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <span>Page {safePage} of {totalPages}</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ padding: '6px 10px', opacity: safePage <= 1 ? 0.5 : 1 }}
            >
              <ChevronLeft size={15} /> Prev
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: '6px 10px', opacity: safePage >= totalPages ? 0.5 : 1 }}
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
