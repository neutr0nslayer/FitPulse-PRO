import { WeightRecord } from '../types/health';

export interface SmartCsvResult {
  source: 'Samsung Health' | 'Apple Health' | 'Google Fit' | 'Withings' | 'Renpho' | 'Generic CSV';
  records: WeightRecord[];
  detectedWeightUnit: 'kg' | 'lbs';
}

export function parseSmartCsv(csvText: string, defaultHeightCm = 178): SmartCsvResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return { source: 'Generic CSV', records: [], detectedWeightUnit: 'kg' };
  }

  let headerIndex = -1;
  for (let i = 0; i < Math.min(8, lines.length); i++) {
    const low = lines[i].toLowerCase();
    if (
      (low.includes('weight') || low.includes('mass') || low.includes('value')) &&
      (low.includes('date') || low.includes('time'))
    ) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) {
    return { source: 'Generic CSV', records: [], detectedWeightUnit: 'kg' };
  }

  const rawHeaders = parseCsvRow(lines[headerIndex]).map((h) => h.trim().toLowerCase());

  // Detect source
  let source: SmartCsvResult['source'] = 'Generic CSV';
  const joined = rawHeaders.join(' ');
  if (joined.includes('start_time') && (joined.includes('datauuid') || joined.includes('basal_metabolic_rate'))) {
    source = 'Samsung Health';
  } else if (joined.includes('time of measurement') || joined.includes('metabolic age')) {
    source = 'Renpho';
  } else if (joined.includes('fat mass') && joined.includes('bone mass')) {
    source = 'Withings';
  } else if (joined.includes('startdate') || joined.includes('hkquantitytypeidentifier')) {
    source = 'Apple Health';
  } else if (joined.includes('average weight') || joined.includes('max weight')) {
    source = 'Google Fit';
  }

  const findCol = (patterns: string[]) =>
    rawHeaders.findIndex((h) => patterns.some((p) => h === p || h.includes(p)));

  const idxDate = findCol(['start_time', 'time of measurement', 'startdate', 'date', 'timestamp', 'time']);
  const idxWeight = findCol(['weight (lb)', 'weight(lb)', 'weight (kg)', 'weight(kg)', 'average weight', 'weight', 'body mass']);
  const idxHeight = findCol(['height']);
  const idxBodyFat = findCol(['body_fat', 'body fat', 'fat (%)', 'fat ratio']);
  const idxMuscle = findCol(['muscle_mass', 'muscle mass']);
  const idxWater = findCol(['total_body_water', 'body water', 'water']);
  const idxBmr = findCol(['basal_metabolic_rate', 'bmr']);
  const idxComment = findCol(['comment', 'notes', 'note']);
  const idxUuid = findCol(['datauuid', 'id']);

  if (idxDate === -1 || idxWeight === -1) {
    return { source, records: [], detectedWeightUnit: 'kg' };
  }

  const weightHeader = rawHeaders[idxWeight] || '';
  const detectedWeightUnit: 'kg' | 'lbs' =
    weightHeader.includes('lb') || weightHeader.includes('pound') ? 'lbs' : 'kg';

  const records: WeightRecord[] = [];
  for (let i = headerIndex + 1; i < lines.length; i++) {
    const row = parseCsvRow(lines[i]);
    if (row.length <= Math.max(idxDate, idxWeight)) continue;

    const timeStr = row[idxDate]?.trim();
    const rawW = parseFloat((row[idxWeight] || '').replace(/[^\d.-]/g, ''));
    if (!timeStr || isNaN(rawW) || rawW <= 0) continue;

    const weightValKg = detectedWeightUnit === 'lbs' ? rawW / 2.20462 : rawW;
    const heightValCm = idxHeight !== -1 && row[idxHeight] ? parseFloat(row[idxHeight]) : defaultHeightCm;
    const bodyFatVal = idxBodyFat !== -1 && row[idxBodyFat] ? parseFloat(row[idxBodyFat].replace(/[^\d.-]/g, '')) : undefined;
    const muscleValRaw = idxMuscle !== -1 && row[idxMuscle] ? parseFloat(row[idxMuscle].replace(/[^\d.-]/g, '')) : undefined;
    const muscleMassVal =
      muscleValRaw && !isNaN(muscleValRaw)
        ? detectedWeightUnit === 'lbs'
          ? muscleValRaw / 2.20462
          : muscleValRaw
        : undefined;
    const waterVal = idxWater !== -1 && row[idxWater] ? parseFloat(row[idxWater].replace(/[^\d.-]/g, '')) : undefined;
    const bmrVal = idxBmr !== -1 && row[idxBmr] ? parseFloat(row[idxBmr].replace(/[^\d.-]/g, '')) : undefined;
    const commentVal = idxComment !== -1 ? row[idxComment]?.trim() : undefined;
    const uuidVal = idxUuid !== -1 && row[idxUuid] ? row[idxUuid].trim() : `imp-${i}-${Date.now()}`;

    let bmi: number | undefined;
    if (heightValCm && heightValCm > 50) {
      const hm = heightValCm / 100;
      bmi = parseFloat((weightValKg / (hm * hm)).toFixed(1));
    }

    records.push({
      id: uuidVal,
      startTime: formatDateTime(timeStr),
      weight: parseFloat(weightValKg.toFixed(1)),
      height: heightValCm && !isNaN(heightValCm) ? heightValCm : undefined,
      bodyFat: bodyFatVal && !isNaN(bodyFatVal) ? parseFloat(bodyFatVal.toFixed(1)) : undefined,
      muscleMass: muscleMassVal ? parseFloat(muscleMassVal.toFixed(1)) : undefined,
      totalBodyWater: waterVal && !isNaN(waterVal) ? parseFloat(waterVal.toFixed(1)) : undefined,
      basalMetabolicRate: bmrVal && !isNaN(bmrVal) ? Math.round(bmrVal) : undefined,
      comment: commentVal || undefined,
      bmi,
    });
  }

  records.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  return { source, records, detectedWeightUnit };
}

export function parseSamsungCsv(csvText: string): WeightRecord[] {
  return parseSmartCsv(csvText).records;
}

function parseCsvRow(rowStr: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < rowStr.length; i++) {
    const char = rowStr[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function formatDateTime(rawStr: string): string {
  const cleaned = rawStr.replace(' ', 'T');
  const d = new Date(cleaned);
  if (!isNaN(d.getTime())) {
    return d.toISOString().slice(0, 19).replace('T', ' ');
  }
  return rawStr;
}
