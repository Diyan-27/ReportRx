// src/pages/patient/TrendsPage.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReports } from '../../utils/firebaseService';
import { referenceRanges, getParameterStatus } from '../../utils/clinicalEngine';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const TRACKED_PARAMS = ['hemoglobin', 'glucose', 'cholesterol', 'tsh', 'wbc', 'creatinine', 'hba1c'];

export default function TrendsPage() {
  const { currentUser, userProfile } = useAuth();
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState('glucose');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    getUserReports(currentUser.uid).then(r => {
      setReports(r); setLoading(false);
    });
  }, [currentUser]);

  const gender = userProfile?.gender || 'male';

  // Build chart data for selected parameter
  const chartData = reports
    .filter(r => r.extractedParameters?.[selected] != null)
    .map(r => ({
      date: r.uploadDate?.toDate?.()?.toLocaleDateString() || 'N/A',
      value: r.extractedParameters[selected]
    }))
    .reverse();

  const range = referenceRanges[selected];
  const [min, max] = range ? (range[gender] || range.male) : [null, null];
  const unit = range?.unit || '';

  // Trend calculation
  let trendIcon = <Minus size={16} />, trendText = 'No change', trendColor = 'var(--muted)';
  if (chartData.length >= 2) {
    const last = chartData[chartData.length - 1].value;
    const prev = chartData[chartData.length - 2].value;
    const pct = (((last - prev) / prev) * 100).toFixed(1);
    if (last > prev) { trendIcon = <TrendingUp size={16} />; trendText = `+${pct}% since last visit`; trendColor = last > max ? 'var(--danger)' : 'var(--success)'; }
    else if (last < prev) { trendIcon = <TrendingDown size={16} />; trendText = `${pct}% since last visit`; trendColor = last < min ? 'var(--warning)' : 'var(--success)'; }
  }

  // Latest status
  const latest = chartData[chartData.length - 1];
  const statusObj = latest ? getParameterStatus(selected, latest.value, gender) : null;

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h2>Health Trends</h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>Track how your lab values change over time across reports.</p>
      </div>

      {/* Parameter selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
        {TRACKED_PARAMS.map(param => {
          const hasData = reports.some(r => r.extractedParameters?.[param] != null);
          return (
            <button
              key={param}
              onClick={() => setSelected(param)}
              disabled={!hasData}
              className={`btn ${selected === param ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              style={{ opacity: hasData ? 1 : 0.4, textTransform: 'capitalize' }}
            >
              {param}
            </button>
          );
        })}
      </div>

      {/* Summary cards */}
      {latest && (
        <div className="grid-3" style={{ marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-label">Latest Value</div>
            <div className="stat-value">{latest.value} <span style={{ fontSize: '1rem', fontWeight: 400, color: 'var(--muted)' }}>{unit}</span></div>
            {statusObj && <span className={`badge badge-${statusObj.status === 'normal' ? 'success' : 'warning'}`}>{statusObj.label}</span>}
          </div>
          <div className="stat-card">
            <div className="stat-label">Trend</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: trendColor, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>
              {trendIcon} {trendText}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Normal Range</div>
            <div className="stat-value" style={{ fontSize: '1.3rem' }}>{min}–{max} <span style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>{unit}</span></div>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="card">
        <h3 style={{ marginBottom: 20, textTransform: 'capitalize' }}>{selected} Over Time</h3>
        {chartData.length === 0 ? (
          <div className="empty-state">
            <TrendingUp size={48} />
            <h3>No trend data yet</h3>
            <p>Upload multiple reports to see trends for <strong>{selected}</strong></p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--border)' }} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--border)' }} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }}
                labelStyle={{ color: 'var(--muted)' }}
              />
              {min && <ReferenceLine y={min} stroke="rgba(75,158,255,0.5)" strokeDasharray="4 4" label={{ value: 'Min', fill: 'var(--muted)', fontSize: 11 }} />}
              {max && max < 9999 && <ReferenceLine y={max} stroke="rgba(239,68,68,0.5)" strokeDasharray="4 4" label={{ value: 'Max', fill: 'var(--muted)', fontSize: 11 }} />}
              <Line type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2.5} dot={{ fill: 'var(--accent)', strokeWidth: 0, r: 5 }} activeDot={{ r: 7 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
