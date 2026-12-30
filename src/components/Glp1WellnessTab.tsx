import React, { useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Syringe,
  HeartPulse,
  Flame,
  Ruler,
  Plus,
  Trash2,
  Droplets,
  Beef,
  Clock,
  CheckCircle2,
  Dumbbell,
  Target,
  ShieldCheck,
} from 'lucide-react';
import {
  BodyMeasurement,
  GoalTarget,
  INJECTION_SITES,
  InjectionSite,
  MEDICATION_DOSE_STEPS,
  ShotLog,
  SymptomEntry,
  UnitSystem,
  UserExtras,
  WeightRecord,
} from '../types/health';
import { convertWeight } from '../utils/storage';

interface Glp1WellnessTabProps {
  extras: UserExtras;
  onUpdateExtras: (next: UserExtras) => void;
  latestRecord?: WeightRecord;
  goal: GoalTarget;
  unit: UnitSystem;
  heightCm: number;
  activeSubTab: 'shots' | 'symptoms' | 'tdee' | 'measurements';
}

export const Glp1WellnessTab: React.FC<Glp1WellnessTabProps> = ({
  extras,
  onUpdateExtras,
  latestRecord,
  goal,
  unit,
  heightCm,
  activeSubTab,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const activeMed = extras.medicationProfile.medication === 'none' ? 'mounjaro' : extras.medicationProfile.medication;
  const subTab = activeSubTab;

  // Recommend least-recently-used injection site
  const recommendedSite = useMemo<InjectionSite>(() => {
    const lastUsed = new Map<InjectionSite, number>();
    extras.shotLogs.forEach((s, idx) => lastUsed.set(s.site, idx));
    let bestSite = INJECTION_SITES[0];
    let lowestIdx = Infinity;
    for (const site of INJECTION_SITES) {
      const seen = lastUsed.has(site) ? lastUsed.get(site)! : -1;
      if (seen < lowestIdx) {
        lowestIdx = seen;
        bestSite = site;
      }
    }
    return bestSite;
  }, [extras.shotLogs]);

  // Next shot countdown
  const nextShotInfo = useMemo(() => {
    if (extras.shotLogs.length === 0) return null;
    const sorted = [...extras.shotLogs].sort((a, b) => a.date.localeCompare(b.date));
    const last = sorted[sorted.length - 1];
    const lastTs = new Date(last.date + 'T12:00:00').getTime();
    const interval = extras.medicationProfile.shotIntervalDays || 7;
    const nextTs = lastTs + interval * 24 * 60 * 60 * 1000;
    const daysLeft = Math.ceil((nextTs - Date.now()) / (24 * 60 * 60 * 1000));
    return {
      lastDate: last.date,
      nextDate: new Date(nextTs).toISOString().slice(0, 10),
      daysLeft,
      lastSite: last.site,
      lastDose: last.doseMg,
      lastMed: last.medication,
    };
  }, [extras.shotLogs, extras.medicationProfile.shotIntervalDays]);

  // Shot form state
  const [shotDate, setShotDate] = useState(todayStr);
  const [shotMed, setShotMed] = useState<'ozempic' | 'mounjaro'>(activeMed);
  const [shotDose, setShotDose] = useState<number>(extras.medicationProfile.currentDoseMg || 2.5);
  const [shotSite, setShotSite] = useState<InjectionSite>(recommendedSite);
  const [shotNotes, setShotNotes] = useState('');

  // Symptom form state
  const [symDate, setSymDate] = useState(todayStr);
  const [nausea, setNausea] = useState(1);
  const [fatigue, setFatigue] = useState(1);
  const [appetiteSuppression, setAppetiteSuppression] = useState(4);
  const [energy, setEnergy] = useState(4);
  const [symNotes, setSymNotes] = useState('');

  // Body measurement form state
  const isImperial = unit === 'lbs';
  const lenUnit = isImperial ? 'in' : 'cm';
  const toLenDisplay = (cm?: number) => (cm ? Number((isImperial ? cm / 2.54 : cm).toFixed(1)) : '');
  const toLenCm = (val: string) => {
    const n = parseFloat(val);
    if (isNaN(n) || n <= 0) return undefined;
    return Number((isImperial ? n * 2.54 : n).toFixed(1));
  };

  const [measDate, setMeasDate] = useState(todayStr);
  const [waistIn, setWaistIn] = useState('');
  const [hipIn, setHipIn] = useState('');
  const [chestIn, setChestIn] = useState('');
  const [neckIn, setNeckIn] = useState('');

  // Handlers
  const handleAddShot = (e: React.FormEvent) => {
    e.preventDefault();
    const newShot: ShotLog = {
      id: `shot-${Date.now()}`,
      date: shotDate,
      medication: shotMed,
      doseMg: shotDose,
      site: shotSite,
      notes: shotNotes.trim() || undefined,
    };
    const nextShots = [...extras.shotLogs, newShot].sort((a, b) => a.date.localeCompare(b.date));
    const doseChanged = extras.medicationProfile.currentDoseMg !== shotDose || extras.medicationProfile.medication !== shotMed;
    onUpdateExtras({
      ...extras,
      shotLogs: nextShots,
      medicationProfile: {
        ...extras.medicationProfile,
        medication: shotMed,
        currentDoseMg: shotDose,
        doseStartDate: doseChanged ? shotDate : extras.medicationProfile.doseStartDate,
      },
    });
    setShotNotes('');
  };

  const handleDeleteShot = (id: string) => {
    onUpdateExtras({ ...extras, shotLogs: extras.shotLogs.filter((s) => s.id !== id) });
  };

  const handleAddSymptom = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: SymptomEntry = {
      id: `sym-${Date.now()}`,
      date: symDate,
      nausea,
      fatigue,
      appetiteSuppression,
      energy,
      notes: symNotes.trim() || undefined,
    };
    onUpdateExtras({
      ...extras,
      symptoms: [...extras.symptoms, entry].sort((a, b) => a.date.localeCompare(b.date)),
    });
    setSymNotes('');
  };

  const handleDeleteSymptom = (id: string) => {
    onUpdateExtras({ ...extras, symptoms: extras.symptoms.filter((s) => s.id !== id) });
  };

  const handleAddMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: BodyMeasurement = {
      id: `meas-${Date.now()}`,
      date: measDate,
      waistCm: toLenCm(waistIn),
      hipCm: toLenCm(hipIn),
      chestCm: toLenCm(chestIn),
      neckCm: toLenCm(neckIn),
    };
    if (!entry.waistCm && !entry.hipCm && !entry.chestCm && !entry.neckCm) return;
    onUpdateExtras({
      ...extras,
      measurements: [...extras.measurements, entry].sort((a, b) => a.date.localeCompare(b.date)),
    });
    setWaistIn('');
    setHipIn('');
    setChestIn('');
    setNeckIn('');
  };

  const handleDeleteMeasurement = (id: string) => {
    onUpdateExtras({ ...extras, measurements: extras.measurements.filter((m) => m.id !== id) });
  };

  // Adaptive TDEE & Protein/Water Calculator (#4)
  const currentWeightKg = latestRecord?.weight || convertWeight(goal.startWeight, goal.unit, 'kg') || 85;
  const defaultGoalWeightKg = convertWeight(goal.targetWeight, goal.unit, 'kg') || 75;
  const [customTargetKg, setCustomTargetKg] = useState<number | null>(null);
  const goalWeightKg = customTargetKg && customTargetKg >= 35 && customTargetKg <= 250 ? customTargetKg : defaultGoalWeightKg;
  const goalWeightDisplay = convertWeight(goalWeightKg, 'kg', unit);
  const currentWeightDisplay = convertWeight(currentWeightKg, 'kg', unit);
  const remainingDisplay = Math.max(0, currentWeightDisplay - goalWeightDisplay);
  const hMeters = heightCm > 50 ? heightCm / 100 : 1.75;
  const targetBmi = goalWeightKg / (hMeters * hMeters);

  const { age, sex, activityMultiplier, calorieDeficit } = extras.tdeeProfile;
  const bmr = Math.round(10 * currentWeightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161));
  const tdee = Math.round(bmr * activityMultiplier);
  const dailyCalories = Math.max(1200, tdee - calorieDeficit);
  // GLP-1 muscle-preserving protein: 1.5-1.8g/kg of target weight (clamped sensibly)
  const proteinMinG = Math.round(Math.max(85, goalWeightKg * 1.5));
  const proteinTargetG = Math.round(Math.max(100, goalWeightKg * 1.8));
  const proteinPerMealMin = Math.round(proteinMinG / 4);
  const proteinPerMealMax = Math.round(proteinTargetG / 3);
  const safeWeeklyMin = convertWeight(currentWeightKg * 0.005, 'kg', unit);
  const safeWeeklyMax = convertWeight(currentWeightKg * 0.01, 'kg', unit);
  const currentMuscleKg = latestRecord?.muscleMass || latestRecord?.skeletalMuscleMass;
  const currentMuscleDisplay = currentMuscleKg ? convertWeight(currentMuscleKg, 'kg', unit) : null;
  const muscleFloorDisplay = currentMuscleDisplay ? currentMuscleDisplay * 0.9 : null;
  const waterLiters = Number((currentWeightKg * 0.035).toFixed(1));
  const waterOz = Math.round(waterLiters * 33.814);

  // Latest Waist-to-Height Ratio
  const latestMeas = extras.measurements.length > 0 ? extras.measurements[extras.measurements.length - 1] : null;
  const whtr = latestMeas?.waistCm && heightCm > 0 ? latestMeas.waistCm / heightCm : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
      {/* 1. Weekly Shot Log & Injection Site Rotation Tracker */}
      {subTab === 'shots' && (
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.16)', color: '#a855f7' }}>
              <Syringe size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                GLP-1 Shot Log &amp; Injection Site Rotation
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Track weekly Ozempic / Mounjaro shots, rotate injection sites, and sync your active dose
              </p>
            </div>
          </div>

          {nextShotInfo && (
            <div style={{
              padding: '8px 14px',
              borderRadius: '12px',
              background: nextShotInfo.daysLeft <= 1 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.12)',
              border: `1px solid ${nextShotInfo.daysLeft <= 1 ? 'rgba(245,158,11,0.35)' : 'rgba(16,185,129,0.3)'}`,
              color: nextShotInfo.daysLeft <= 1 ? '#f59e0b' : '#10b981',
              fontSize: '0.82rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <Clock size={15} />
              {nextShotInfo.daysLeft <= 0
                ? `Next shot due today (${nextShotInfo.nextDate})`
                : `Next shot in ${nextShotInfo.daysLeft}d (${nextShotInfo.nextDate})`}
            </div>
          )}
        </div>

        <form onSubmit={handleAddShot} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '5px' }}>Medication</label>
            <select
              className="form-input"
              value={shotMed}
              onChange={(e) => {
                const m = e.target.value as 'ozempic' | 'mounjaro';
                setShotMed(m);
                setShotDose(MEDICATION_DOSE_STEPS[m][0]);
              }}
            >
              <option value="mounjaro">Mounjaro (Tirzepatide)</option>
              <option value="ozempic">Ozempic (Semaglutide)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '5px' }}>Dose (mg)</label>
            <select
              className="form-input"
              value={shotDose}
              onChange={(e) => setShotDose(parseFloat(e.target.value))}
            >
              {MEDICATION_DOSE_STEPS[shotMed].map((mg) => (
                <option key={mg} value={mg}>{mg} mg</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '5px' }}>Shot Date</label>
            <input type="date" className="form-input" value={shotDate} onChange={(e) => setShotDate(e.target.value)} required />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Site <span style={{ color: '#10b981' }}>(Suggested: {recommendedSite})</span>
            </label>
            <select className="form-input" value={shotSite} onChange={(e) => setShotSite(e.target.value as InjectionSite)}>
              {INJECTION_SITES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '5px' }}>Notes (optional)</label>
            <input type="text" className="form-input" placeholder="e.g. No sting" value={shotNotes} onChange={(e) => setShotNotes(e.target.value)} />
          </div>

          <button type="submit" className="btn-primary" style={{ justifyContent: 'center', height: '42px' }}>
            <Plus size={16} /> Log Shot
          </button>
        </form>

        {extras.shotLogs.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Showing all {extras.shotLogs.length} logged injection{extras.shotLogs.length === 1 ? '' : 's'} (newest first)
              </span>
            </div>
            <div style={{ overflowX: 'auto', maxHeight: '520px', overflowY: 'auto', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-card-elevated)', zIndex: 2 }}>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 10px' }}>Date</th>
                    <th style={{ padding: '10px 10px' }}>Medication</th>
                    <th style={{ padding: '10px 10px' }}>Dose</th>
                    <th style={{ padding: '10px 10px' }}>Injection Site</th>
                    <th style={{ padding: '10px 10px' }}>Notes</th>
                    <th style={{ padding: '10px 10px', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {[...extras.shotLogs].reverse().map((s) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '9px 10px', color: 'var(--text-main)', fontWeight: 600, whiteSpace: 'nowrap' }}>{s.date}</td>
                      <td style={{ padding: '9px 10px', color: 'var(--accent-violet)', textTransform: 'capitalize', fontWeight: 600 }}>{s.medication}</td>
                      <td style={{ padding: '9px 10px', color: 'var(--accent)', fontWeight: 700, whiteSpace: 'nowrap' }}>{s.doseMg} mg</td>
                      <td style={{ padding: '9px 10px', color: 'var(--text-main)' }}>{s.site}</td>
                      <td style={{ padding: '9px 10px', color: 'var(--text-muted)' }}>{s.notes || '—'}</td>
                      <td style={{ padding: '9px 10px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteShot(s.id)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', padding: '4px' }}
                          title="Delete shot log"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      )}

      {/* 2. Adaptive TDEE, Calorie Deficit, Protein & Water Targets (#4) */}
      {subTab === 'tdee' && (
      <>
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.16)', color: '#f59e0b' }}>
            <Flame size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Adaptive TDEE, Protein &amp; Hydration Targets
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Recalculates automatically from your latest weight ({convertWeight(currentWeightKg, 'kg', unit).toFixed(1)} {unit}) &amp; height ({heightCm} cm)
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '18px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Age</label>
            <input
              type="number"
              className="form-input"
              min={16}
              max={95}
              value={age}
              onChange={(e) => onUpdateExtras({ ...extras, tdeeProfile: { ...extras.tdeeProfile, age: parseInt(e.target.value, 10) || 30 } })}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Sex (Mifflin-St Jeor)</label>
            <select
              className="form-input"
              value={sex}
              onChange={(e) => onUpdateExtras({ ...extras, tdeeProfile: { ...extras.tdeeProfile, sex: e.target.value as 'male' | 'female' } })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Activity Level</label>
            <select
              className="form-input"
              value={activityMultiplier}
              onChange={(e) => onUpdateExtras({ ...extras, tdeeProfile: { ...extras.tdeeProfile, activityMultiplier: parseFloat(e.target.value) } })}
            >
              <option value={1.2}>Sedentary (1.2x)</option>
              <option value={1.375}>Lightly Active (1.375x)</option>
              <option value={1.55}>Moderately Active (1.55x)</option>
              <option value={1.725}>Very Active (1.725x)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Daily Deficit (kcal)</label>
            <select
              className="form-input"
              value={calorieDeficit}
              onChange={(e) => onUpdateExtras({ ...extras, tdeeProfile: { ...extras.tdeeProfile, calorieDeficit: parseInt(e.target.value, 10) } })}
            >
              <option value={300}>Mild (-300 kcal)</option>
              <option value={500}>Standard (-500 kcal)</option>
              <option value={750}>Aggressive (-750 kcal)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Flame size={14} color="#f59e0b" /> Daily Calorie Target
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#f59e0b', marginTop: '4px' }}>{dailyCalories} kcal</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Maintenance TDEE: {tdee} • BMR: {bmr}</div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Beef size={14} color="#10b981" /> Muscle-Preserving Protein
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#10b981', marginTop: '4px' }}>
              {proteinMinG}–{proteinTargetG} g/day
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              1.5–1.8 g/kg of {goalWeightDisplay.toFixed(1)} {unit} target weight
            </div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(6, 182, 212, 0.08)', border: '1px solid rgba(6, 182, 212, 0.25)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Droplets size={14} color="#06b6d4" /> Daily Water Target
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#06b6d4', marginTop: '4px' }}>
              {waterLiters} L ({waterOz} oz)
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>35 ml/kg to support digestion &amp; recovery</div>
          </div>
        </div>
      </div>

      {/* Target Weight Muscle Preservation Section (Desktop & Mobile Responsive) */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.16)', color: 'var(--accent)' }}>
              <Dumbbell size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Target Weight Muscle Preservation
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Lean-mass protection targets calibrated to your {goalWeightDisplay.toFixed(1)} {unit} target weight
              </p>
            </div>
          </div>

          {/* Inline Target Weight Adjuster */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Target ({unit}):
            </label>
            <input
              type="number"
              step="0.5"
              min={unit === 'kg' ? 35 : 80}
              max={unit === 'kg' ? 250 : 550}
              className="form-input"
              style={{ width: '96px', padding: '7px 10px', fontSize: '0.86rem' }}
              value={Number(goalWeightDisplay.toFixed(1))}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v > 0) {
                  setCustomTargetKg(convertWeight(v, unit, 'kg'));
                }
              }}
            />
            {customTargetKg !== null && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: '0.74rem' }}
                onClick={() => setCustomTargetKg(null)}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px', marginBottom: '16px' }}>
          <div className="neu-inset-sm" style={{ padding: '14px 16px', borderRadius: '14px' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Target size={14} color="var(--accent)" /> Target Weight Reference
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '4px' }}>
              {goalWeightDisplay.toFixed(1)} {unit}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {remainingDisplay > 0 ? `${remainingDisplay.toFixed(1)} ${unit} remaining` : 'Target reached'} • Target BMI {targetBmi.toFixed(1)}
            </div>
          </div>

          <div className="neu-inset-sm" style={{ padding: '14px 16px', borderRadius: '14px' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Beef size={14} color="#10b981" /> Per-Meal Protein Split
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#10b981', marginTop: '4px' }}>
              {proteinPerMealMin}–{proteinPerMealMax} g/meal
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Across 3–4 meals to trigger muscle protein synthesis
            </div>
          </div>

          <div className="neu-inset-sm" style={{ padding: '14px 16px', borderRadius: '14px' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={14} color="var(--accent-cyan)" /> Muscle-Sparing Pace Cap
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent-cyan)', marginTop: '4px' }}>
              {safeWeeklyMin.toFixed(2)}–{safeWeeklyMax.toFixed(2)} {unit}/wk
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              0.5%–1.0% body weight/wk minimizes lean loss
            </div>
          </div>

          <div className="neu-inset-sm" style={{ padding: '14px 16px', borderRadius: '14px' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Dumbbell size={14} color="var(--accent-violet)" /> {currentMuscleDisplay ? 'Lean Mass Floor (≥90%)' : 'Strength Cadence'}
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent-violet)', marginTop: '4px' }}>
              {muscleFloorDisplay ? `≥ ${muscleFloorDisplay.toFixed(1)} ${unit}` : '2–4× / week'}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {currentMuscleDisplay
                ? `Current logged muscle: ${currentMuscleDisplay.toFixed(1)} ${unit}`
                : 'Progressive resistance training preserves lean mass'}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px 18px',
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'var(--accent-soft)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.78rem',
            color: 'var(--text-main)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={14} color="var(--accent)" /> <strong>Protein:</strong> {proteinMinG}–{proteinTargetG} g/day
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={14} color="var(--accent)" /> <strong>Pace Cap:</strong> ≤ {safeWeeklyMax.toFixed(2)} {unit}/wk
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={14} color="var(--accent)" /> <strong>Resistance:</strong> 2–4 sessions/wk
          </span>
        </div>
      </div>
      </>
      )}

      {/* 3. Side-Effect & Appetite Journal (#2) */}
      {subTab === 'symptoms' && (
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(244, 63, 94, 0.15)', color: '#f43f5e' }}>
            <HeartPulse size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Side-Effect &amp; Appetite Journal
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Rate daily symptoms (0 = None, 5 = Strong) to correlate dose steps with how you feel
            </p>
          </div>
        </div>

        <form onSubmit={handleAddSymptom} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '18px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Date</label>
            <input type="date" className="form-input" value={symDate} onChange={(e) => setSymDate(e.target.value)} required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Nausea: <strong>{nausea}/5</strong></label>
            <input type="range" min={0} max={5} value={nausea} onChange={(e) => setNausea(parseInt(e.target.value, 10))} style={{ width: '100%', accentColor: '#f43f5e' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Fatigue: <strong>{fatigue}/5</strong></label>
            <input type="range" min={0} max={5} value={fatigue} onChange={(e) => setFatigue(parseInt(e.target.value, 10))} style={{ width: '100%', accentColor: '#f59e0b' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Appetite Control: <strong>{appetiteSuppression}/5</strong></label>
            <input type="range" min={0} max={5} value={appetiteSuppression} onChange={(e) => setAppetiteSuppression(parseInt(e.target.value, 10))} style={{ width: '100%', accentColor: '#06b6d4' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Energy: <strong>{energy}/5</strong></label>
            <input type="range" min={0} max={5} value={energy} onChange={(e) => setEnergy(parseInt(e.target.value, 10))} style={{ width: '100%', accentColor: '#10b981' }} />
          </div>
          <button type="submit" className="btn-primary" style={{ justifyContent: 'center', height: '42px' }}>
            <Plus size={16} /> Log Check-In
          </button>
        </form>

        {extras.symptoms.length > 0 && (
          <>
            <div style={{ height: '240px', width: '100%', marginBottom: '14px' }}>
              <Line
                data={{
                  labels: extras.symptoms.map((s) => s.date),
                  datasets: [
                    { label: 'Appetite Control', data: extras.symptoms.map((s) => s.appetiteSuppression), borderColor: '#06b6d4', tension: 0.3, borderWidth: 2.5 },
                    { label: 'Energy', data: extras.symptoms.map((s) => s.energy), borderColor: '#10b981', tension: 0.3, borderWidth: 2.5 },
                    { label: 'Nausea', data: extras.symptoms.map((s) => s.nausea), borderColor: '#f43f5e', tension: 0.3, borderWidth: 2 },
                    { label: 'Fatigue', data: extras.symptoms.map((s) => s.fatigue), borderColor: '#f59e0b', tension: 0.3, borderWidth: 2 },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { min: 0, max: 5, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                  },
                  plugins: { legend: { position: 'top', align: 'end', labels: { color: '#9ca3af', usePointStyle: true } } },
                }}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {[...extras.symptoms].reverse().slice(0, 5).map((s) => (
                <div key={s.id} style={{
                  padding: '6px 10px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  <strong>{s.date}</strong>
                  <span style={{ color: '#06b6d4' }}>Appetite {s.appetiteSuppression}</span>
                  <span style={{ color: '#10b981' }}>Energy {s.energy}</span>
                  <span style={{ color: '#f43f5e' }}>Nausea {s.nausea}</span>
                  <button type="button" onClick={() => handleDeleteSymptom(s.id)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      )}

      {/* 4. Body Measurements & Non-Scale Victories (#5) */}
      {subTab === 'measurements' && (
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
              <Ruler size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Body Measurements &amp; Non-Scale Victories ({lenUnit})
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Track waist, hip, chest &amp; neck circumference plus Waist-to-Height Ratio
              </p>
            </div>
          </div>

          {whtr !== null && (
            <div style={{
              padding: '6px 12px',
              borderRadius: '10px',
              fontSize: '0.8rem',
              fontWeight: 600,
              background: whtr < 0.5 ? 'rgba(16,185,129,0.15)' : whtr < 0.6 ? 'rgba(245,158,11,0.15)' : 'rgba(244,63,94,0.15)',
              color: whtr < 0.5 ? '#10b981' : whtr < 0.6 ? '#f59e0b' : '#f43f5e',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <CheckCircle2 size={15} />
              Waist-to-Height Ratio: {whtr.toFixed(2)} ({whtr < 0.5 ? 'Healthy < 0.50' : whtr < 0.6 ? 'Elevated' : 'High Risk'})
            </div>
          )}
        </div>

        <form onSubmit={handleAddMeasurement} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '18px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Date</label>
            <input type="date" className="form-input" value={measDate} onChange={(e) => setMeasDate(e.target.value)} required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Waist ({lenUnit})</label>
            <input type="number" step="0.1" className="form-input" placeholder={isImperial ? '34.5' : '88.0'} value={waistIn} onChange={(e) => setWaistIn(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Hip ({lenUnit})</label>
            <input type="number" step="0.1" className="form-input" placeholder={isImperial ? '38.0' : '97.0'} value={hipIn} onChange={(e) => setHipIn(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Chest ({lenUnit})</label>
            <input type="number" step="0.1" className="form-input" placeholder={isImperial ? '40.0' : '102.0'} value={chestIn} onChange={(e) => setChestIn(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Neck ({lenUnit})</label>
            <input type="number" step="0.1" className="form-input" placeholder={isImperial ? '15.0' : '38.0'} value={neckIn} onChange={(e) => setNeckIn(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary" style={{ justifyContent: 'center', height: '42px' }}>
            <Plus size={16} /> Add
          </button>
        </form>

        {extras.measurements.length > 0 && (
          <>
            <div style={{ height: '240px', width: '100%', marginBottom: '14px' }}>
              <Line
                data={{
                  labels: extras.measurements.map((m) => m.date),
                  datasets: [
                    { label: `Waist (${lenUnit})`, data: extras.measurements.map((m) => (m.waistCm ? Number(toLenDisplay(m.waistCm)) : null)), borderColor: '#10b981', tension: 0.3, borderWidth: 2.5 },
                    { label: `Hip (${lenUnit})`, data: extras.measurements.map((m) => (m.hipCm ? Number(toLenDisplay(m.hipCm)) : null)), borderColor: '#06b6d4', tension: 0.3, borderWidth: 2 },
                    { label: `Chest (${lenUnit})`, data: extras.measurements.map((m) => (m.chestCm ? Number(toLenDisplay(m.chestCm)) : null)), borderColor: '#8b5cf6', tension: 0.3, borderWidth: 2 },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                  },
                  plugins: { legend: { position: 'top', align: 'end', labels: { color: '#9ca3af', usePointStyle: true } } },
                }}
              />
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '7px 10px' }}>Date</th>
                    <th style={{ padding: '7px 10px' }}>Waist</th>
                    <th style={{ padding: '7px 10px' }}>Hip</th>
                    <th style={{ padding: '7px 10px' }}>Chest</th>
                    <th style={{ padding: '7px 10px' }}>Neck</th>
                    <th style={{ padding: '7px 10px', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {[...extras.measurements].reverse().map((m) => (
                    <tr key={m.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <td style={{ padding: '7px 10px', fontWeight: 600 }}>{m.date}</td>
                      <td style={{ padding: '7px 10px', color: '#10b981' }}>{m.waistCm ? `${toLenDisplay(m.waistCm)} ${lenUnit}` : '—'}</td>
                      <td style={{ padding: '7px 10px' }}>{m.hipCm ? `${toLenDisplay(m.hipCm)} ${lenUnit}` : '—'}</td>
                      <td style={{ padding: '7px 10px' }}>{m.chestCm ? `${toLenDisplay(m.chestCm)} ${lenUnit}` : '—'}</td>
                      <td style={{ padding: '7px 10px' }}>{m.neckCm ? `${toLenDisplay(m.neckCm)} ${lenUnit}` : '—'}</td>
                      <td style={{ padding: '7px 10px', textAlign: 'right' }}>
                        <button type="button" onClick={() => handleDeleteMeasurement(m.id)} style={{ background: 'none', border: 'none', color: '#f43f5e', cursor: 'pointer' }}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
};
