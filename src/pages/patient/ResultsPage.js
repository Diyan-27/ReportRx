// src/pages/patient/ResultsPage.js
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReports } from '../../utils/firebaseService';
import { getParameterStatus, referenceRanges } from '../../utils/clinicalEngine';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';

export default function ResultsPage() {
  const { currentUser, userProfile } = useAuth();
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    getUserReports(currentUser.uid).then(r => {
      setReports(r);
      setLoading(false);
    });
  }, [currentUser]);

  const gender = userProfile?.gender || 'male';

  // Remove duplicate dates (clean UI)
  const uniqueReports = useMemo(() => {
    const map = new Map();
    reports.forEach((r) => {
      const date = r.uploadDate?.toDate?.();
      if (!date) return;
      const key = date.toDateString();
      if (!map.has(key)) map.set(key, r);
    });
    return Array.from(map.values());
  }, [reports]);

  const report = uniqueReports[selected];
  const params = report?.extractedParameters || {};

  const formatDate = (timestamp) => {
    const date = timestamp?.toDate?.();
    if (!date) return 'Recent upload';
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  // 🧠 SMART AI MEDICAL INSIGHT MAP (RESTORED + UPGRADED)
  const adviceMap = {
    hemoglobin: {
      high: 'High hemoglobin may indicate dehydration or underlying conditions. Stay well-hydrated and consult a physician if persistent.',
      low: 'Low hemoglobin suggests possible anemia. Increase iron-rich foods like spinach, lentils, dates, and consider a medical evaluation.',
      normal: 'Your hemoglobin level is within the healthy range and supports proper oxygen transport.'
    },
    glucose: {
      high: 'Elevated glucose detected. Reduce sugary foods, refined carbs, and schedule a diabetes screening if consistently high.',
      low: 'Low glucose levels may cause fatigue or dizziness. Maintain regular meals and monitor symptoms.',
      normal: 'Your blood glucose levels are within the healthy clinical range.'
    },
    cholesterol: {
      high: 'High cholesterol increases cardiovascular risk. Reduce saturated fats, exercise regularly, and recheck lipid profile in 3 months.',
      low: 'Low cholesterol is usually not concerning but should be clinically reviewed if symptomatic.',
      normal: 'Your cholesterol levels support good heart health.'
    },
    tsh: {
      high: 'Elevated TSH may indicate hypothyroidism. A repeat thyroid test and endocrinology consultation is recommended.',
      low: 'Low TSH may suggest hyperthyroidism. Clinical evaluation is advised.',
      normal: 'Your thyroid function appears clinically normal.'
    },
    wbc: {
      high: 'Elevated WBC may indicate infection or inflammation. Follow-up testing may be required.',
      low: 'Low WBC may reduce immunity. Avoid infections and consult your doctor if persistent.',
      normal: 'Your immune cell levels are within the normal healthy range.'
    },
    creatinine: {
      high: 'High creatinine may suggest reduced kidney function. Stay hydrated and repeat kidney function tests.',
      low: 'Low creatinine is usually not clinically significant on its own.',
      normal: 'Your kidney function markers are within the normal range.'
    },
    hba1c: {
      high: 'High HbA1c indicates poor long-term blood sugar control. Diabetes management and lifestyle changes are recommended.',
      low: 'Low HbA1c is generally safe but should be interpreted clinically.',
      normal: 'Excellent long-term blood sugar control.'
    },
    platelets: {
      high: 'High platelet count may increase clotting risk. Clinical review is recommended.',
      low: 'Low platelets may increase bleeding risk. Medical follow-up is advised.',
      normal: 'Your platelet levels are within the normal clotting range.'
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  if (uniqueReports.length === 0) return (
    <div className="card">
      <div className="empty-state">
        <Activity size={48} />
        <h3>No results yet</h3>
        <p>Upload a report first to see your AI clinical analysis here.</p>
      </div>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          My Results
          
        </h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>
          Plain-language explanations of your medical reports with AI risk analysis.
        </p>
      </div>

      {/* AI Report Dropdown */}
      {uniqueReports.length > 1 && (
        <div
          style={{
            marginBottom: 26,
            padding: '18px 22px',
            borderRadius: 18,
            background: 'linear-gradient(135deg, #f8fafc, #eef2ff)',
            border: '1px solid var(--border)',
            boxShadow: '0 10px 24px rgba(0,0,0,0.05)',
            position: 'relative'
          }}
        >
          <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700, marginBottom: 12 }}>
            🧠 AI Analyzed Reports
          </div>

          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{
              width: '100%',
              padding: '16px 18px',
              borderRadius: 14,
              border: '1px solid var(--border)',
              background: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: 600
            }}
          >
            <span> Latest Report: {formatDate(report?.uploadDate)}</span>
            <ChevronDown size={18} />
          </button>

          {dropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 22,
                right: 22,
                marginTop: 8,
                background: '#ffffff',
                borderRadius: 14,
                border: '1px solid var(--border)',
                boxShadow: '0 14px 30px rgba(0,0,0,0.08)',
                zIndex: 10,
                maxHeight: 260,
                overflowY: 'auto'
              }}
            >
              {uniqueReports.map((r, i) => (
                <div
                  key={r.id || i}
                  onClick={() => {
                    setSelected(i);
                    setDropdownOpen(false);
                  }}
                  style={{
                    padding: '14px 16px',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border)',
                    background: selected === i ? '#eef2ff' : '#fff',
                    fontWeight: selected === i ? 700 : 500
                  }}
                >
                  {i === 0
                    ? ` Latest: ${formatDate(r.uploadDate)}`
                    : `📊 ${formatDate(r.uploadDate)}`}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Risk Summary Card */}
      <div
        className="card"
        style={{
          marginBottom: 22,
          display: 'flex',
          gap: 20,
          alignItems: 'center',
          borderRadius: 18,
          padding: 22,
          boxShadow: '0 12px 28px rgba(0,0,0,0.05)'
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', textTransform: 'uppercase' }}>
            📅 Report Date
          </div>
          <div style={{ fontWeight: 800, fontSize: '1.5rem', marginTop: 6 }}>
            {formatDate(report?.uploadDate)}
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>
            {report?.reportType} • AI Clinical Interpretation
          </div>
        </div>

        <div
          style={{
            textAlign: 'center',
            background: 'linear-gradient(135deg,#f1f5f9,#eef2ff)',
            padding: '18px 26px',
            borderRadius: 16,
            minWidth: 130
          }}
        >
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>AI Risk Level</div>
          <div
            style={{
              fontWeight: 900,
              fontSize: '2.8rem',
              color:
                report?.riskLevel === 'Low'
                  ? 'var(--success)'
                  : report?.riskLevel === 'High'
                  ? 'var(--danger)'
                  : 'var(--warning)'
            }}
          >
            {report?.riskScore ?? '—'}
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>
            {report?.riskLevel}
          </div>
        </div>
      </div>

      {/* Parameters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {Object.entries(params).map(([key, value]) => {
          if (!referenceRanges[key]) return null;

          const range = referenceRanges[key];
          const { status, label } = getParameterStatus(key, value, gender);
          const [min, max] = range[gender] || range.male;
          const unit = range.unit;
          const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
          const isExpanded = expanded[key];

          const insight =
            adviceMap[key]?.[status] ||
            `Your ${key} level is ${status} compared to the clinical reference range.`;

          const barColor =
            status === 'normal'
              ? 'var(--success)'
              : status === 'low'
              ? '#3b82f6'
              : 'var(--danger)';

          return (
            <div
              key={key}
              style={{
  background:
    status === 'normal'
      ? 'linear-gradient(135deg, #ecfdf5, #f0fdf4)'
      : status === 'low'
      ? 'linear-gradient(135deg, #eff6ff, #eef2ff)'
      : 'linear-gradient(135deg, #fef2f2, #fff1f2)',
  border:
    status === 'normal'
      ? '1px solid #bbf7d0'
      : status === 'low'
      ? '1px solid #bfdbfe'
      : '1px solid #fecaca',
  borderRadius: 16,
  overflow: 'hidden',
  boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
  transition: 'all 0.25s ease'
}}
            >
              <button
                onClick={() => setExpanded(e => ({ ...e, [key]: !e[key] }))}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  padding: '18px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: 17, textTransform: 'capitalize' }}>
                      {key}
                    </span>
                    <span className={`badge badge-${status === 'normal' ? 'success' : status === 'low' ? 'info' : 'warning'}`}>
                      {label}
                    </span>
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${pct}%`,
                        background: barColor,
                        height: 9,
                        borderRadius: 8
                      }}
                    />
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>{value}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{unit}</div>
                </div>

                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>

              {isExpanded && (
                <div style={{ padding: '0 20px 20px', borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>
                    Normal Range: {min} – {max} {unit}
                  </div>

                  <div
                    style={{
                     background:
  status === 'normal'
    ? '#ecfdf5'
    : status === 'low'
    ? '#eff6ff'
    : '#fef2f2',
border:
  status === 'normal'
    ? '1px solid #bbf7d0'
    : status === 'low'
    ? '1px solid #bfdbfe'
    : '1px solid #fecaca',
                      borderRadius: 12,
                      padding: '14px 16px',
                      fontSize: 14,
                      lineHeight: 1.6
                    }}
                  >
                     💡{insight}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}