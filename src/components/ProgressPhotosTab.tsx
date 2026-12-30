import React, { useEffect, useRef, useState } from 'react';
import { Camera, Lock, Trash2, Columns2, Upload } from 'lucide-react';
import { ProgressPhoto, UnitSystem, WeightRecord } from '../types/health';
import {
  compressImageFile,
  deleteProgressPhoto,
  getAllProgressPhotos,
  saveProgressPhoto,
} from '../utils/photoDb';
import { convertWeight } from '../utils/storage';

interface ProgressPhotosTabProps {
  latestRecord?: WeightRecord;
  unit: UnitSystem;
  activeSubTab?: 'timeline' | 'saved';
}

export const ProgressPhotosTab: React.FC<ProgressPhotosTabProps> = ({
  latestRecord,
  unit,
  activeSubTab = 'timeline',
}) => {
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [label, setLabel] = useState('');
  const [weightInput, setWeightInput] = useState(
    latestRecord ? convertWeight(latestRecord.weight, 'kg', unit).toFixed(1) : ''
  );
  const [beforeId, setBeforeId] = useState<string>('');
  const [afterId, setAfterId] = useState<string>('');
  const [sliderPct, setSliderPct] = useState<number>(50);
  const [isUploading, setIsUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadPhotos = async () => {
    const list = await getAllProgressPhotos();
    setPhotos(list);
    if (list.length >= 2) {
      setBeforeId((prev) => prev || list[0].id);
      setAfterId((prev) => prev || list[list.length - 1].id);
    }
  };

  useEffect(() => {
    loadPhotos();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const dataUrl = await compressImageFile(file);
      const numW = parseFloat(weightInput);
      const weightKg = !isNaN(numW) && numW > 0 ? convertWeight(numW, unit, 'kg') : latestRecord?.weight;
      const newPhoto: ProgressPhoto = {
        id: `photo-${Date.now()}`,
        date,
        weightKg,
        label: label.trim() || undefined,
        dataUrl,
        createdAt: Date.now(),
      };
      await saveProgressPhoto(newPhoto);
      setLabel('');
      await loadPhotos();
    } catch (err) {
      console.error('Failed to save progress photo', err);
      alert('Could not process image file.');
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    await deleteProgressPhoto(id);
    const list = await getAllProgressPhotos();
    setPhotos(list);
    if (beforeId === id) setBeforeId(list[0]?.id || '');
    if (afterId === id) setAfterId(list[list.length - 1]?.id || '');
  };

  const beforePhoto = photos.find((p) => p.id === beforeId) || photos[0];
  const afterPhoto = photos.find((p) => p.id === afterId) || photos[photos.length - 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '24px' }}>
      {/* Upload Card */}
      {activeSubTab === 'timeline' && (
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <Camera size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Private Progress Photo Timeline
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Stored 100% locally in your browser&apos;s IndexedDB — never uploaded to any server
              </p>
            </div>
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '10px',
            background: 'rgba(16, 185, 129, 0.12)',
            color: '#10b981',
            fontSize: '0.78rem',
            fontWeight: 600,
          }}>
            <Lock size={14} /> Offline &amp; Device-Only
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Date</label>
            <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Weight ({unit})</label>
            <input type="number" step="0.1" className="form-input" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder="Optional" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Milestone Label</label>
            <input type="text" className="form-input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Month 3 Check-in" />
          </div>
          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
            <button
              type="button"
              className="btn-primary"
              onClick={() => fileRef.current?.click()}
              disabled={isUploading}
              style={{ width: '100%', justifyContent: 'center', height: '42px' }}
            >
              <Upload size={16} /> {isUploading ? 'Saving...' : 'Add Photo'}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Before / After Comparison Slider */}
      {activeSubTab === 'timeline' && photos.length >= 2 && beforePhoto && afterPhoto && (
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Columns2 size={18} color="#06b6d4" /> Before / After Comparison Slider
            </h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <select className="form-input" style={{ width: 'auto', padding: '6px 10px', fontSize: '0.82rem' }} value={beforePhoto.id} onChange={(e) => setBeforeId(e.target.value)}>
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>Before: {p.date} {p.label ? `(${p.label})` : ''}</option>
                ))}
              </select>
              <select className="form-input" style={{ width: 'auto', padding: '6px 10px', fontSize: '0.82rem' }} value={afterPhoto.id} onChange={(e) => setAfterId(e.target.value)}>
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>After: {p.date} {p.label ? `(${p.label})` : ''}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{
            position: 'relative',
            maxWidth: '520px',
            height: '420px',
            margin: '0 auto',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.12)',
            background: '#000',
          }}>
            {/* After image (base) */}
            <img
              src={afterPhoto.dataUrl}
              alt="After"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {/* Before image (clipped) */}
            <div style={{
              position: 'absolute',
              inset: 0,
              width: `${sliderPct}%`,
              overflow: 'hidden',
              borderRight: '3px solid #10b981',
            }}>
              <img
                src={beforePhoto.dataUrl}
                alt="Before"
                style={{ width: '520px', maxWidth: 'none', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div style={{ position: 'absolute', top: '12px', left: '12px', padding: '4px 10px', borderRadius: '8px', background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: '0.75rem', fontWeight: 600 }}>
              Before: {beforePhoto.date}
            </div>
            <div style={{ position: 'absolute', top: '12px', right: '12px', padding: '4px 10px', borderRadius: '8px', background: 'rgba(16,185,129,0.85)', color: '#fff', fontSize: '0.75rem', fontWeight: 600 }}>
              After: {afterPhoto.date}
            </div>
          </div>

          <div style={{ maxWidth: '520px', margin: '14px auto 0' }}>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderPct}
              onChange={(e) => setSliderPct(parseInt(e.target.value, 10))}
              style={{ width: '100%', accentColor: '#10b981' }}
            />
          </div>
        </div>
      )}

      {/* Gallery Grid */}
      {activeSubTab === 'saved' && (
      <div className="glass-card" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
          Saved Photos ({photos.length})
        </h3>
        {photos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            No progress photos added yet. Upload 2 or more photos to unlock the interactive Before/After comparison slider.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '16px' }}>
            {photos.map((p) => (
              <div key={p.id} style={{
                borderRadius: '14px',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(0,0,0,0.25)',
              }}>
                <img src={p.dataUrl} alt={p.label || p.date} style={{ width: '100%', height: '210px', objectFit: 'cover', display: 'block' }} />
                <div style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>{p.date}</div>
                    <div style={{ fontSize: '0.74rem', color: '#10b981' }}>
                      {p.weightKg ? `${convertWeight(p.weightKg, 'kg', unit).toFixed(1)} ${unit}` : ''}{p.label ? ` • ${p.label}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    style={{ background: 'none', border: 'none', color: '#f43f5e', cursor: 'pointer', padding: '4px' }}
                    title="Delete photo"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
};
