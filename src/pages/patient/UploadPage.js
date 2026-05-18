// src/pages/patient/UploadPage.js
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { runOCR } from '../../utils/ocrEngine';
import {
  generateAlerts,
  calculateRiskScore,
  generatePatientExplanation,
} from '../../utils/clinicalEngine';
import {
  uploadReportFile,
  saveReport,
  saveAlerts,
  saveFollowUps
} from '../../utils/firebaseService';
import {
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  X,
  Activity
} from 'lucide-react';

const STEPS = ['Upload', 'OCR Processing', 'Analysis', 'Complete'];

export default function UploadPage() {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [step, setStep] = useState(0);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [manualMode, setManualMode] = useState(false);

  const [manualParams, setManualParams] = useState({
    hemoglobin: '',
    glucose: '',
    cholesterol: '',
    tsh: '',
    wbc: '',
    creatinine: '',
    systolic: '',
    diastolic: '',
    hba1c: '',
    age: '',
    smoking: false
  });

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }

  function updateManual(key, val) {
    setManualParams(prev => ({ ...prev, [key]: val }));
  }

  async function processFile() {
    if (!currentUser) {
      setError('User not authenticated.');
      return;
    }

    if (!file && !manualMode) {
      setError('Please upload a file or use manual entry.');
      return;
    }

    try {
      setError('');
      setStep(1);

      let extracted = {};
      let medications = [];
      let rawText = '';
      let lowConfidence = false;

      // ───────── OCR (IMAGE / PDF) ─────────
      if (!manualMode && file) {
        const ocrResult = await runOCR(file, setOcrProgress);

        if (!ocrResult || !ocrResult.success) {
          setError('OCR failed: ' + (ocrResult?.error || 'Unknown error'));
          setStep(0);
          return;
        }

        extracted = ocrResult.extracted || {};
        medications = ocrResult.medications || [];
        rawText = ocrResult.rawText || '';
        lowConfidence = ocrResult.lowConfidence || false;
      } else {
        // ───────── MANUAL ENTRY (SAFE PARSE) ─────────
        Object.entries(manualParams).forEach(([k, v]) => {
          if (k === 'smoking') return;
          if (v !== '' && !isNaN(parseFloat(v))) {
            extracted[k] = parseFloat(v);
          }
        });
      }

      // Show spinner (Analysis step)
      setStep(2);

      await new Promise(res => setTimeout(res, 300));

      const gender = userProfile?.gender || 'male';
      const age = extracted.age || parseInt(manualParams.age) || 40;

      const riskData = {
        age,
        cholesterol: extracted.cholesterol ?? 0,
        glucose: extracted.glucose ?? 0,
        systolic: extracted.systolic ?? 120,
        diastolic: extracted.diastolic ?? 80,
        smoking: manualParams.smoking ?? false,
        hemoglobin: extracted.hemoglobin ?? 0,
        tsh: extracted.tsh ?? 0
      };

      // ───────── SAFE ANALYSIS ─────────
      let risk = { score: 0, level: 'Low', reasons: [] };
      let alerts = [];
      let explanation = [];
      let followUps = [];

      try {
        risk = calculateRiskScore(riskData) || risk;
      } catch (e) {
        console.warn('Risk calc failed:', e);
      }

      try {
        alerts = generateAlerts(extracted, medications, gender) || [];
      } catch (e) {
        console.warn('Alerts failed:', e);
      }

      try {
        explanation =
          generatePatientExplanation(extracted, risk, gender) || [];
      } catch (e) {
        console.warn('Explanation failed:', e);
      }

      try {
        if (typeof generateFollowUps === 'function') {
          followUps =
            generateFollowUps(extracted, medications) || [];
        }
      } catch (e) {
        console.warn('FollowUps failed:', e);
      }

      // ✅ CRITICAL FIX: DEFINE reportData (WAS MISSING → CAUSED YOUR ERROR)
      const reportData = {
        fileUrl: '', // Spark plan safe (no storage CORS crash)
        reportType: manualMode
          ? 'MANUAL_ENTRY'
          : file?.type?.includes('pdf')
          ? 'PDF'
          : 'IMAGE',
        extractedParameters: extracted,
        medications,
        riskScore: risk.score,
        riskLevel: risk.level,
        lowConfidence,
        rawText: rawText.slice(0, 2000)
      };

      // ───────── FIRESTORE SAVE (SAFE) ─────────
      let reportRef = null;
      try {
        reportRef = await saveReport(currentUser.uid, reportData);

        if (alerts.length) {
          await saveAlerts(currentUser.uid, alerts, reportRef.id);
        }

        if (followUps.length) {
          await saveFollowUps(currentUser.uid, followUps, reportRef.id);
        }
      } catch (dbErr) {
        console.warn('Firestore save skipped:', dbErr.message);
      }

      // ⭐ GUARANTEES RESULT SCREEN SHOWS (FOR IMAGE + MANUAL)
      setResult({
        reportId: reportRef?.id || 'local',
        extracted,
        medications,
        risk,
        alerts,
        explanation,
        followUps,
        rawText,
        lowConfidence
      });

      setStep(3);

    } catch (err) {
      console.error('PROCESS FILE ERROR:', err);
      setError('Processing failed: ' + err.message);
      setStep(0);
    }
  }

  if (step === 3 && result) {
    return <ResultPreview result={result} navigate={navigate} />;
  }

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <h2 style={{ marginBottom: 20 }}>Upload Medical Report</h2>

      {error && (
        <div className="alert error">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {(step === 1 || step === 2) && (
        <div className="card" style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div className="spinner" />
          <h3>
            {step === 1 ? 'Running OCR Analysis…' : 'Computing Clinical Intelligence…'}
          </h3>
          {step === 1 && <p>OCR Progress: {ocrProgress}%</p>}
        </div>
      )}

      {step === 0 && (
        <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
            <button
              onClick={() => setManualMode(false)}
              className={`btn ${!manualMode ? 'btn-primary' : 'btn-secondary'}`}
            >
              <FileText size={15} /> Upload Image / PDF
            </button>

            <button
              onClick={() => setManualMode(true)}
              className={`btn ${manualMode ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Activity size={15} /> Manual Entry
            </button>
          </div>

          {!manualMode ? (
            <div
              className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.pdf"
                style={{ display: 'none' }}
                onChange={(e) => setFile(e.target.files[0])}
              />

              {file ? (
                <div style={{ textAlign: 'center' }}>
                  <CheckCircle size={40} />
                  <div>{file.name}</div>
                </div>
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <Upload size={40} />
                  <div>Drop your report here or click to browse</div>
                </div>
              )}
            </div>
          ) : (
            <ManualEntryForm params={manualParams} onChange={updateManual} />
          )}

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: 20 }}
            onClick={processFile}
            disabled={!manualMode && !file}
          >
            <Activity size={18} /> Analyze Report
          </button>
        </>
      )}
    </div>
  );
}
// ───────── RESULT PREVIEW (MISSING COMPONENT FIX) ─────────
function ResultPreview({ result, navigate }) {
  if (!result) return null;

  const { risk, alerts, explanation, followUps, medications, lowConfidence } = result;

  const riskColor =
    risk?.level === 'High'
      ? 'var(--danger)'
      : risk?.level === 'Moderate'
      ? 'var(--warning)'
      : 'var(--success)';

  return (
    <div
      style={{
        maxWidth: 760,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        animation: 'fadeIn 0.5s ease'
      }}
    >
      {/* SUCCESS HEADER */}
      <div
        className="card"
        style={{
          textAlign: 'center',
          padding: '32px 20px',
          borderRadius: 16
        }}
      >
        <CheckCircle size={48} color="var(--success)" />
        <h2 style={{ marginTop: 12, fontWeight: 700 }}>
          Analysis Complete
        </h2>

        {lowConfidence && (
          <div
            style={{
              marginTop: 10,
              padding: '6px 12px',
              background: 'rgba(245,158,11,0.1)',
              border: '1px solid rgba(245,158,11,0.4)',
              borderRadius: 20,
              fontSize: 13,
              display: 'inline-block'
            }}
          >
            ⚠ Low OCR Confidence — verify values
          </div>
        )}
      </div>

      {/* RISK SCORE CARD */}
      <div
        className="card"
        style={{
          textAlign: 'center',
          padding: '28px',
          borderRadius: 16
        }}
      >
        <div
          style={{
            fontSize: 14,
            color: 'var(--muted)',
            marginBottom: 6,
            letterSpacing: '0.5px'
          }}
        >
          Cardiovascular Risk Score
        </div>

        <div
          style={{
            fontSize: '4rem',
            fontWeight: 800,
            color: riskColor,
            lineHeight: 1,
            transition: 'all 0.3s ease'
          }}
        >
          {risk?.score ?? 0}
        </div>

        <div
          style={{
            marginTop: 8,
            padding: '6px 16px',
            borderRadius: 20,
            display: 'inline-block',
            background:
              risk?.level === 'High'
                ? 'rgba(239,68,68,0.15)'
                : risk?.level === 'Moderate'
                ? 'rgba(245,158,11,0.15)'
                : 'rgba(34,197,94,0.15)',
            border: `1px solid ${riskColor}`,
            fontWeight: 600,
            fontSize: 14
          }}
        >
          {risk?.level ?? 'Low'} Risk
        </div>
      </div>

      {/* ALERTS */}
      {alerts?.length > 0 && (
        <div className="card" style={{ borderRadius: 16 }}>
          <h3 style={{ marginBottom: 14 }}>
            Clinical Alerts ({alerts.length})
          </h3>

          {alerts.map((a, i) => (
            <div
              key={i}
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                marginBottom: 10,
                background:
                  a.severity === 'CRITICAL'
                    ? 'rgba(239,68,68,0.12)'
                    : 'rgba(245,158,11,0.12)',
                border: '1px solid var(--border)'
              }}
            >
              <strong>{a.severity}</strong> — {a.message}
            </div>
          ))}
        </div>
      )}

      {/* RESULTS EXPLAINED */}
      {explanation?.length > 0 && (
        <div className="card" style={{ borderRadius: 16 }}>
          <h3 style={{ marginBottom: 14 }}>Results Explained</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {explanation.map((e, i) => (
              <div
                key={i}
                style={{
                  padding: '14px',
                  borderRadius: 12,
                  background: 'var(--surface2)',
                  border: '1px solid var(--border)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 600
                  }}
                >
                  <span>{e.parameter}</span>
                  <span>{e.value}</span>
                </div>

                <div
                  style={{
                    fontSize: 13,
                    color: 'var(--muted)',
                    marginTop: 6
                  }}
                >
                  {e.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FOLLOW UPS */}
      {followUps?.length > 0 && (
        <div className="card" style={{ borderRadius: 16 }}>
          <h3 style={{ marginBottom: 14 }}>Recommended Follow-Ups</h3>

          {followUps.map((f, i) => (
            <div
              key={i}
              style={{
                padding: '10px 0',
                borderBottom:
                  i < followUps.length - 1
                    ? '1px solid var(--border)'
                    : 'none'
              }}
            >
              ✔ {f.reason} — <span style={{ color: 'var(--muted)' }}>{f.dueIn}</span>
            </div>
          ))}
        </div>
      )}

      {/* MEDICATIONS */}
      {medications?.length > 0 && (
        <div className="card" style={{ borderRadius: 16 }}>
          <h3 style={{ marginBottom: 14 }}>Medications Detected</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {medications.map((m, i) => (
              <span key={i} className="chip">
                {m}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* CTA BUTTON */}
      <button
        className="btn btn-primary btn-lg"
        style={{ width: '100%', justifyContent: 'center' }}
        onClick={() => navigate('/patient/results')}
      >
        View Full Dashboard
      </button>
    </div>
  );
}
function ManualEntryForm({ params, onChange }) {
  const fields = [
    { key: 'hemoglobin', label: 'Hemoglobin (g/dL)' },
    { key: 'glucose', label: 'Glucose (mg/dL)' },
    { key: 'cholesterol', label: 'Cholesterol (mg/dL)' },
    { key: 'tsh', label: 'TSH (mIU/L)' },
    { key: 'wbc', label: 'WBC (K/µL)' },
    { key: 'creatinine', label: 'Creatinine (mg/dL)' },
    { key: 'systolic', label: 'Systolic BP (mmHg)' },
    { key: 'diastolic', label: 'Diastolic BP (mmHg)' },
    { key: 'hba1c', label: 'HbA1c (%)' },
    { key: 'age', label: 'Age (years)' }
  ];

  return (
    <div className="card">
      <h3>Enter Lab Values</h3>

      <div className="grid-2">
        {fields.map((f) => (
          <div key={f.key} className="form-group">
            <label className="form-label">{f.label}</label>
            <input
              className="form-input"
              type="number"
              value={params[f.key]}
              onChange={(e) => onChange(f.key, e.target.value)}
            />
          </div>
        ))}
      </div>

      <div style={{ marginTop: 15 }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={params.smoking}
            onChange={(e) => onChange('smoking', e.target.checked)}
          />
          Patient is a smoker
        </label>
      </div>
    </div>
  );
}
