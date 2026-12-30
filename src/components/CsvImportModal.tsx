import React, { useRef, useState } from 'react';
import { Upload, X, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { UnitSystem, WeightRecord } from '../types/health';
import { parseSmartCsv, SmartCsvResult } from '../utils/csvParser';
import { convertWeight } from '../utils/storage';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmImport: (records: WeightRecord[]) => void;
  defaultHeightCm: number;
  unit: UnitSystem;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onConfirmImport,
  defaultHeightCm,
  unit,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<SmartCsvResult | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const result = parseSmartCsv(text, defaultHeightCm);
      if (result.records.length === 0) {
        setParsed(null);
        setError('No valid weight rows found. Ensure your CSV has Date/Time and Weight columns.');
      } else {
        setParsed(result);
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  const handleConfirm = () => {
    if (!parsed || parsed.records.length === 0) return;
    onConfirmImport(parsed.records);
    setParsed(null);
    setFileName('');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-card modal-content" style={{ width: '100%', maxWidth: '580px', padding: '26px', borderRadius: '22px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileSpreadsheet size={20} color="#06b6d4" /> Smart-Scale CSV Importer
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Auto-detects Samsung Health, Apple Health, Google Fit, Withings, Renpho &amp; generic CSVs
            </p>
          </div>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} style={{ display: 'none' }} />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => fileRef.current?.click()}
          style={{ width: '100%', justifyContent: 'center', padding: '18px', borderStyle: 'dashed', marginBottom: '14px' }}
        >
          <Upload size={18} /> {fileName ? `Selected: ${fileName} (Click to change)` : 'Choose CSV File to Preview'}
        </button>

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: '10px', background: 'rgba(244,63,94,0.14)', color: '#f43f5e', fontSize: '0.84rem', marginBottom: '12px' }}>
            {error}
          </div>
        )}

        {parsed && (
          <div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <span style={{ padding: '4px 10px', borderRadius: '8px', background: 'rgba(16,185,129,0.15)', color: '#10b981', fontSize: '0.78rem', fontWeight: 600 }}>
                Source: {parsed.source}
              </span>
              <span style={{ padding: '4px 10px', borderRadius: '8px', background: 'rgba(6,182,212,0.15)', color: '#06b6d4', fontSize: '0.78rem', fontWeight: 600 }}>
                {parsed.records.length} Records Detected ({parsed.detectedWeightUnit})
              </span>
            </div>

            <div style={{ maxHeight: '190px', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', marginBottom: '16px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '7px 10px' }}>Date</th>
                    <th style={{ padding: '7px 10px' }}>Weight ({unit})</th>
                    <th style={{ padding: '7px 10px' }}>BMI</th>
                    <th style={{ padding: '7px 10px' }}>Body Fat</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.records.slice(0, 6).map((r) => (
                    <tr key={r.id} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <td style={{ padding: '6px 10px' }}>{r.startTime.slice(0, 10)}</td>
                      <td style={{ padding: '6px 10px', fontWeight: 600 }}>{convertWeight(r.weight, 'kg', unit).toFixed(1)}</td>
                      <td style={{ padding: '6px 10px' }}>{r.bmi ? r.bmi.toFixed(1) : '—'}</td>
                      <td style={{ padding: '6px 10px' }}>{r.bodyFat ? `${r.bodyFat}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button type="button" className="btn-primary" onClick={handleConfirm} style={{ width: '100%', justifyContent: 'center' }}>
              <CheckCircle2 size={16} /> Import {parsed.records.length} Records
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
