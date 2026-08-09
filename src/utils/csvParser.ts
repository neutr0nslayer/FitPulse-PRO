import { WeightRecord } from '../types/health';

export function parseSamsungCsv(csvText: string): WeightRecord[] {
  const lines = csvText.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
  
  if (lines.length < 2) return [];

  let headerIndex = -1;
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    if (lines[i].includes('start_time') && lines[i].includes('weight')) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) return [];

  const headers = parseCsvRow(lines[headerIndex]).map(h => h.trim().toLowerCase());
  
  const getIndex = (name: string) => headers.indexOf(name.toLowerCase());
  
  const idxStartTime = getIndex('start_time');
  const idxWeight = getIndex('weight');
  const idxHeight = getIndex('height');
  const idxBodyFat = getIndex('body_fat');
  const idxBodyFatMass = getIndex('body_fat_mass');
  const idxMuscleMass = getIndex('muscle_mass');
  const idxSkeletalMuscleMass = getIndex('skeletal_muscle_mass');
  const idxFatFreeMass = getIndex('fat_free_mass');
  const idxBmr = getIndex('basal_metabolic_rate');
  const idxWater = getIndex('total_body_water');
  const idxComment = getIndex('comment');
  const idxUuid = getIndex('datauuid');

  const records: WeightRecord[] = [];

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const row = parseCsvRow(lines[i]);
    if (row.length <= idxWeight) continue;

    const timeStr = row[idxStartTime]?.trim();
    const weightValKg = parseFloat(row[idxWeight]);

    if (!timeStr || isNaN(weightValKg) || weightValKg <= 0) continue;

    const heightValCm = idxHeight !== -1 && row[idxHeight] ? parseFloat(row[idxHeight]) : undefined;
    const bodyFatVal = idxBodyFat !== -1 && row[idxBodyFat] ? parseFloat(row[idxBodyFat]) : undefined;
    const bodyFatMassVal = idxBodyFatMass !== -1 && row[idxBodyFatMass] ? parseFloat(row[idxBodyFatMass]) : undefined;
    const muscleMassVal = idxMuscleMass !== -1 && row[idxMuscleMass] ? parseFloat(row[idxMuscleMass]) : undefined;
    const skeletalMuscleVal = idxSkeletalMuscleMass !== -1 && row[idxSkeletalMuscleMass] ? parseFloat(row[idxSkeletalMuscleMass]) : undefined;
    const fatFreeVal = idxFatFreeMass !== -1 && row[idxFatFreeMass] ? parseFloat(row[idxFatFreeMass]) : undefined;
    const bmrVal = idxBmr !== -1 && row[idxBmr] ? parseFloat(row[idxBmr]) : undefined;
    const waterVal = idxWater !== -1 && row[idxWater] ? parseFloat(row[idxWater]) : undefined;
    const commentVal = idxComment !== -1 ? row[idxComment]?.trim() : undefined;
    const uuidVal = idxUuid !== -1 && row[idxUuid] ? row[idxUuid].trim() : `rec-${i}-${Date.now()}`;

    // Standard BMI formula: weight (kg) / [height (m)]^2
    let bmi: number | undefined = undefined;
    if (heightValCm && heightValCm > 0) {
      const heightMeters = heightValCm / 100;
      bmi = parseFloat((weightValKg / (heightMeters * heightMeters)).toFixed(1));
    }

    records.push({
      id: uuidVal,
      startTime: formatDateTime(timeStr),
      weight: parseFloat(weightValKg.toFixed(1)), // base stored in kg
      height: heightValCm,
      bodyFat: bodyFatVal ? parseFloat(bodyFatVal.toFixed(1)) : undefined,
      bodyFatMass: bodyFatMassVal ? parseFloat(bodyFatMassVal.toFixed(1)) : undefined,
      muscleMass: muscleMassVal ? parseFloat(muscleMassVal.toFixed(1)) : undefined,
      skeletalMuscleMass: skeletalMuscleVal ? parseFloat(skeletalMuscleVal.toFixed(1)) : undefined,
      fatFreeMass: fatFreeVal ? parseFloat(fatFreeVal.toFixed(1)) : undefined,
      basalMetabolicRate: bmrVal ? Math.round(bmrVal) : undefined,
      totalBodyWater: waterVal ? parseFloat(waterVal.toFixed(1)) : undefined,
      comment: commentVal,
      bmi
    });
  }

  return records.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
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
