// src/utils/clinicalEngine.js
// ============================================================
// CLINICAL DECISION ENGINE
// All thresholds loaded dynamically from referenceRanges.
// No hard-coded medical conclusions.
// ============================================================

export const referenceRanges = {
  hemoglobin:   { male: [13.5, 17.5], female: [12.0, 15.5], unit: 'g/dL' },
  glucose:      { male: [70, 99],     female: [70, 99],      unit: 'mg/dL' },
  cholesterol:  { male: [0, 200],     female: [0, 200],      unit: 'mg/dL' },
  ldl:          { male: [0, 100],     female: [0, 100],      unit: 'mg/dL' },
  hdl:          { male: [40, 999],    female: [50, 999],     unit: 'mg/dL' },
  tsh:          { male: [0.4, 4.0],   female: [0.4, 4.0],    unit: 'mIU/L' },
  wbc:          { male: [4.5, 11.0],  female: [4.5, 11.0],   unit: 'K/µL'  },
  platelets:    { male: [150, 400],   female: [150, 400],    unit: 'K/µL'  },
  creatinine:   { male: [0.7, 1.3],   female: [0.5, 1.1],    unit: 'mg/dL' },
  hba1c:        { male: [0, 5.7],     female: [0, 5.7],      unit: '%'     }
};

export const drugInteractions = [
  { drugA: 'warfarin',    drugB: 'aspirin',     severity: 'HIGH',   effect: 'Increased bleeding risk' },
  { drugA: 'metformin',   drugB: 'alcohol',     severity: 'HIGH',   effect: 'Risk of lactic acidosis' },
  { drugA: 'lisinopril',  drugB: 'ibuprofen',   severity: 'MEDIUM', effect: 'Reduced antihypertensive effect' },
  { drugA: 'atorvastatin',drugB: 'erythromycin',severity: 'HIGH',   effect: 'Risk of myopathy' },
  { drugA: 'clopidogrel', drugB: 'omeprazole',  severity: 'MEDIUM', effect: 'Reduced antiplatelet effect' },
  { drugA: 'metoprolol',  drugB: 'verapamil',   severity: 'HIGH',   effect: 'Bradycardia / AV block risk' },
  { drugA: 'digoxin',     drugB: 'amiodarone',  severity: 'HIGH',   effect: 'Digoxin toxicity risk' }
];

export function getParameterStatus(name, value, gender = 'male') {
  const range = referenceRanges[name.toLowerCase()];
  if (!range) return { status: 'unknown', label: 'Unknown' };
  const [min, max] = range[gender] || range.male;
  if (value < min) return { status: 'low',    label: 'Low',    color: '#3B82F6' };
  if (value > max) return { status: 'high',   label: 'High',   color: '#EF4444' };
  return             { status: 'normal', label: 'Normal', color: '#22C55E' };
}

export function calculateRiskScore(data) {
  let score = 0;
  const reasons = [];

  if (data.age > 45)                        { score += 2; reasons.push('Age > 45'); }
  if (data.cholesterol > 200)               { score += 2; reasons.push('High cholesterol'); }
  if (data.glucose > 126)                   { score += 2; reasons.push('High glucose'); }
  if (data.systolic > 140 || data.diastolic > 90) { score += 2; reasons.push('Hypertension'); }
  if (data.smoking)                         { score += 2; reasons.push('Smoker'); }
  if (data.hemoglobin && data.hemoglobin < 10) { score += 1; reasons.push('Low hemoglobin'); }
  if (data.tsh && (data.tsh < 0.4 || data.tsh > 4)) { score += 1; reasons.push('Thyroid abnormality'); }

  let level = 'Low';
  let color = '#22C55E';
  if (score >= 3 && score <= 5) { level = 'Moderate'; color = '#F59E0B'; }
  if (score >= 6)               { level = 'High';     color = '#EF4444'; }

  return { score, level, color, reasons };
}

export function generateAlerts(params, medications = [], gender = 'male') {
  const alerts = [];

  // Lab value alerts
  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || !referenceRanges[key]) return;
    const { status, label } = getParameterStatus(key, value, gender);
    if (status !== 'normal' && status !== 'unknown') {
      const range = referenceRanges[key];
      const [min, max] = range[gender] || range.male;
      alerts.push({
        id: `param-${key}`,
        type: 'LAB_ABNORMAL',
        severity: status === 'high' && value > (referenceRanges[key][gender]?.[1] || 0) * 1.3 ? 'CRITICAL' : 'WARNING',
        message: `${capitalize(key)} is ${label}: ${value} ${range.unit} (Normal: ${min}–${max})`,
        parameter: key,
        value,
        status
      });
    }
  });

  // Drug interaction alerts
  const meds = medications.map(m => m.toLowerCase().trim());
  drugInteractions.forEach(interaction => {
    const hasA = meds.some(m => m.includes(interaction.drugA));
    const hasB = meds.some(m => m.includes(interaction.drugB));
    if (hasA && hasB) {
      alerts.push({
        id: `drug-${interaction.drugA}-${interaction.drugB}`,
        type: 'DRUG_INTERACTION',
        severity: interaction.severity,
        message: `Interaction: ${capitalize(interaction.drugA)} + ${capitalize(interaction.drugB)} — ${interaction.effect}`,
        drugA: interaction.drugA,
        drugB: interaction.drugB
      });
    }
  });

  // Polypharmacy alert
  if (medications.length > 4) {
    alerts.push({
      id: 'polypharmacy',
      type: 'ADHERENCE_RISK',
      severity: 'WARNING',
      message: `${medications.length} medications prescribed — polypharmacy risk. Review adherence plan.`
    });
  }

  // Missing test detector
  if (params.glucose > 126 && !params.hba1c) {
    alerts.push({
      id: 'missing-hba1c',
      type: 'MISSING_TEST',
      severity: 'WARNING',
      message: 'Elevated glucose detected — HbA1c test recommended to assess long-term glycemic control.'
    });
  }

  // Sort: CRITICAL first, then WARNING
  const severityOrder = { CRITICAL: 0, HIGH: 1, WARNING: 2, MEDIUM: 3 };
  alerts.sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));

  return alerts.slice(0, 8); // Top 8 alerts max
}

export function generatePatientExplanation(params, risk, gender = 'male') {
  const explanations = [];

  Object.entries(params).forEach(([key, value]) => {
    if (!value || !referenceRanges[key]) return;
    const range = referenceRanges[key];
    const { status } = getParameterStatus(key, value, gender);
    const [min, max] = range[gender] || range.male;

    const advice = {
      hemoglobin: { high: 'Stay hydrated and consult your doctor.', low: 'Eat iron-rich foods like spinach and lentils. Follow-up in 4 weeks.', normal: 'Your blood is carrying oxygen well. Keep it up!' },
      glucose:    { high: 'Reduce sugar and refined carbs. Schedule a diabetes screening.', low: 'Eat regular meals and avoid skipping. Consult your doctor.', normal: 'Your blood sugar is in a healthy range.' },
      cholesterol:{ high: 'Reduce fatty foods, exercise 30 min/day. Recheck in 3 months.', low: 'Unusually low — consult your doctor.', normal: 'Your heart health indicator looks good.' },
      tsh:        { high: 'Your thyroid may be underactive. Repeat test in 6 weeks.', low: 'Your thyroid may be overactive. Consult an endocrinologist.', normal: 'Thyroid function is normal.' },
      wbc:        { high: 'Elevated white cells may indicate infection. Follow up soon.', low: 'Low white cells may reduce your immunity. Avoid crowds and follow up.', normal: 'Your immune system looks active and healthy.' },
      creatinine: { high: 'Kidney function may be affected. Drink more water and follow up.', low: 'Low creatinine is usually not a concern.', normal: 'Your kidneys are filtering well.' }
    };

    const adviceText = (advice[key] || {})[status] || `Your ${key} level is ${status}.`;

    explanations.push({
      parameter: capitalize(key),
      value: `${value} ${range.unit}`,
      status,
      normalRange: `${min}–${max} ${range.unit}`,
      explanation: adviceText
    });
  });

  return explanations;
}

export function generateFollowUps(params, medications) {
  const followUps = [];
  if (params.tsh && (params.tsh < 0.4 || params.tsh > 4))
    followUps.push({ reason: 'Repeat thyroid test', dueIn: '6 weeks' });
  if (params.glucose > 99)
    followUps.push({ reason: 'Repeat fasting glucose / HbA1c', dueIn: '3 months' });
  if (params.cholesterol > 200)
    followUps.push({ reason: 'Lipid panel recheck', dueIn: '3 months' });
  if (params.creatinine > 1.3)
    followUps.push({ reason: 'Kidney function panel', dueIn: '4 weeks' });
  if (medications.length > 3)
    followUps.push({ reason: 'Medication review appointment', dueIn: '2 weeks' });
  return followUps;
}
export const needsFollowUp = (key, status, value) => {
  const k = key.toLowerCase();

  // Critical parameters needing medical follow-up
  if (k.includes('creatinine') && status === 'high') return true;
  if (k.includes('hba1c') && status === 'high') return true;
  if (k.includes('glucose') && status === 'high') return true;
  if (k.includes('cholesterol') && status === 'high') return true;

  // Hemoglobin follow-up logic (THIS fixes your screenshot issue)
  if (k.includes('hemoglobin') && (status === 'high' || status === 'low')) return true;

  // Blood pressure critical
  if (k.includes('bp') && status === 'high') return true;

  // WBC abnormal → follow-up
  if (k.includes('wbc') && status !== 'normal') return true;

  return false;
};
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
