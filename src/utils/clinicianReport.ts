import { GoalTarget, MEDICATION_DOSE_STEPS, UnitSystem, UserExtras, WeightRecord } from '../types/health';
import { computeReportAnalytics, formatRateValue, formatWeightValue } from './forecastAnalytics';

export function openClinicianReport(params: {
  userName: string;
  records: WeightRecord[];
  goal: GoalTarget;
  unit: UnitSystem;
  heightCm: number;
  extras: UserExtras;
}): void {
  const { userName, records, goal, unit, heightCm, extras } = params;
  const analytics = computeReportAnalytics(records, goal, heightCm);
  const mult = unit === 'lbs' ? 2.20462 : 1;

  const med = extras.medicationProfile;
  const medLabel =
    med.medication === 'mounjaro'
      ? `Mounjaro (Tirzepatide) — ${med.currentDoseMg} mg`
      : med.medication === 'ozempic'
      ? `Ozempic (Semaglutide) — ${med.currentDoseMg} mg`
      : 'None logged';

  let nextDoseStr = 'N/A';
  if (med.medication !== 'none') {
    const steps = MEDICATION_DOSE_STEPS[med.medication];
    const idx = steps.findIndex((s) => Math.abs(s - med.currentDoseMg) < 0.01);
    nextDoseStr = idx >= 0 && idx < steps.length - 1 ? `${steps[idx + 1]} mg` : 'Max Standard Dose';
  }

  const backtestRows = analytics.backtest
    .map(
      (b) => `
      <tr>
        <td>${b.model}</td>
        <td>${(b.maeKg * mult).toFixed(2)} ${unit}</td>
        <td>${(b.rmseKg * mult).toFixed(2)} ${unit}</td>
        <td>${b.finalDayErrorKg >= 0 ? '+' : ''}${(b.finalDayErrorKg * mult).toFixed(2)} ${unit}</td>
      </tr>`
    )
    .join('');

  const milestoneRows = analytics.milestones
    .map(
      (m) => `
      <tr>
        <td><strong>${m.label}</strong></td>
        <td>${formatWeightValue(m.targetWeightKg, unit)} ${unit}</td>
        <td>${m.targetBmi.toFixed(1)}</td>
        <td>${m.expEtaDate ? `${m.expEtaDate} (${m.expDaysFromNow}d)` : 'Beyond asymptote'}</td>
        <td>${m.momEtaDate ? `${m.momEtaDate} (${m.momDaysFromNow}d)` : '—'}</td>
      </tr>`
    )
    .join('');

  const recentShots = [...extras.shotLogs]
    .reverse()
    .slice(0, 6)
    .map(
      (s) => `
      <tr>
        <td>${s.date}</td>
        <td style="text-transform:capitalize">${s.medication}</td>
        <td>${s.doseMg} mg</td>
        <td>${s.site}</td>
        <td>${s.notes || '—'}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>FitPulse Pro — Clinician Progress Report</title>
  <style>
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1e293b; background: #f8fafc; margin: 0; padding: 28px; line-height: 1.55; }
    .container { max-width: 960px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 36px 40px; }
    .top-bar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 22px; }
    h1 { margin: 0 0 4px; font-size: 1.7rem; }
    h2 { font-size: 1.15rem; margin: 28px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    .muted { color: #64748b; font-size: 0.9rem; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 18px 0; }
    .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
    .kpi-label { font-size: 0.72rem; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi-val { font-size: 1.35rem; font-weight: 700; margin-top: 4px; }
    .kpi-sub { font-size: 0.8rem; color: #10b981; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin: 10px 0 18px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    th { background: #f8fafc; color: #64748b; font-size: 0.76rem; text-transform: uppercase; }
    .callout { background: #eff6ff; border-left: 4px solid #2563eb; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 14px 0; font-size: 0.9rem; }
    .print-btn { background: #10b981; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.9rem; }
    @media print { .no-print { display: none; } body { background: #fff; padding: 0; } .container { border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="top-bar">
      <div>
        <h1>FitPulse Pro — Clinician Progress Report</h1>
        <div class="muted">Patient: <strong>${userName}</strong> &middot; Range: ${analytics.startDate} to ${analytics.endDate} (${analytics.totalDays} days / ${analytics.totalWeeks.toFixed(1)} weeks) &middot; Height: ${heightCm} cm</div>
      </div>
      <button class="print-btn no-print" onclick="window.print()">Print / Save PDF</button>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">Starting Weight</div>
        <div class="kpi-val">${formatWeightValue(analytics.startWeightKg, unit)} ${unit}</div>
        <div class="kpi-sub" style="color:#64748b">BMI ${analytics.startBmi.toFixed(1)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Current Weight</div>
        <div class="kpi-val">${formatWeightValue(analytics.currentWeightKg, unit)} ${unit}</div>
        <div class="kpi-sub">BMI ${analytics.currentBmi.toFixed(1)} (${(analytics.currentBmi - analytics.startBmi).toFixed(1)} pts)</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Total Weight Lost</div>
        <div class="kpi-val">-${formatWeightValue(Math.abs(analytics.totalLostKg), unit)} ${unit}</div>
        <div class="kpi-sub">-${Math.abs(analytics.totalLostPct).toFixed(1)}% body weight</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Average Pace</div>
        <div class="kpi-val">${formatRateValue(analytics.avgPaceKgPerWeek, unit)} ${unit}/wk</div>
        <div class="kpi-sub">Current Vel: ${formatRateValue(analytics.expParams.currentVelocityKgPerWk, unit)} ${unit}/wk</div>
      </div>
    </div>

    <div class="callout">
      <strong>Active GLP-1 Protocol:</strong> ${medLabel} (Started: ${med.doseStartDate || '—'}) &middot; <strong>Next Standard Step:</strong> ${nextDoseStr}<br/>
      <strong>18-Month Physiological Projection:</strong> ${formatWeightValue(analytics.expParams.projected540dKg, unit)} ${unit} (Fitted Asymptote: ${formatWeightValue(analytics.expParams.asymptoteKg, unit)} ${unit}, Half-Life: ~${Math.round(analytics.expParams.halfLifeDays)} days)
    </div>

    ${backtestRows ? `
    <h2>Out-of-Sample Model Backtest (${analytics.backtestWindowDays}-Day Window)</h2>
    <table>
      <thead><tr><th>Model</th><th>Test MAE</th><th>Test RMSE</th><th>Final-Day Error</th></tr></thead>
      <tbody>${backtestRows}</tbody>
    </table>` : ''}

    ${milestoneRows ? `
    <h2>Estimated Milestone Dates</h2>
    <table>
      <thead><tr><th>Milestone</th><th>Target Weight</th><th>BMI</th><th>Exp. Decay ETA</th><th>60d Momentum ETA</th></tr></thead>
      <tbody>${milestoneRows}</tbody>
    </table>` : ''}

    ${recentShots ? `
    <h2>Recent GLP-1 Shot History</h2>
    <table>
      <thead><tr><th>Date</th><th>Medication</th><th>Dose</th><th>Injection Site</th><th>Notes</th></tr></thead>
      <tbody>${recentShots}</tbody>
    </table>` : ''}

    <p class="muted" style="margin-top:24px;font-size:0.8rem">Generated by FitPulse Pro on ${new Date().toLocaleString()}. Mathematical projections are for informational discussion with your healthcare provider.</p>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1020,height=800');
  if (!win) {
    alert('Popup blocked — please allow popups for this site to view/print the clinician report.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
