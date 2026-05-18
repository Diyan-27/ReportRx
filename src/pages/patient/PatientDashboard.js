// src/pages/patient/PatientDashboard.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReports, getUserAlerts, getUserFollowUps } from '../../utils/firebaseService';
import { Activity, Bell, Calendar, Upload, TrendingUp, AlertCircle, CheckCircle, ArrowRight } from 'lucide-react';

export default function PatientDashboard() {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports]   = useState([]);
  const [alerts, setAlerts]     = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    Promise.all([
      getUserReports(currentUser.uid),
      getUserAlerts(currentUser.uid),
      getUserFollowUps(currentUser.uid)
    ]).then(([r, a, f]) => {
      setReports(r); setAlerts(a); setFollowUps(f); setLoading(false);
    }).catch(() => setLoading(false));
  }, [currentUser]);

  const unread = alerts.filter(a => !a.readStatus).length;
  const pending = followUps.filter(f => !f.completed).length;
  const latestReport = reports[0];
  const latestRisk = latestReport?.riskLevel || '—';
  const riskColors = { Low: 'var(--success)', Moderate: 'var(--warning)', High: 'var(--danger)' };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  return (
    <div>
      {/* Greeting */}
      <div style={{ marginBottom: 28 }}>
        <h2>Good to see you, {userProfile?.name?.split(' ')[0] || 'there'} 👋</h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>
          Here's your health summary. {reports.length === 0 ? 'Upload your first report to get started.' : `You have ${reports.length} report${reports.length > 1 ? 's' : ''} on file.`}
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'Reports Uploaded', value: reports.length, icon: Activity, color: 'var(--accent)' },
          { label: 'Unread Alerts', value: unread, icon: Bell, color: unread > 0 ? 'var(--danger)' : 'var(--success)' },
          { label: 'Pending Follow-Ups', value: pending, icon: Calendar, color: pending > 0 ? 'var(--warning)' : 'var(--success)' },
          { label: 'Current Risk Level', value: latestRisk, icon: TrendingUp, color: riskColors[latestRisk] || 'var(--muted)' }
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <Icon size={20} color={color} />
            <div className="stat-value" style={{ color }}>{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Upload CTA */}
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(75,158,255,0.08), rgba(123,97,255,0.08))', border: '1px solid rgba(75,158,255,0.2)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
            <Upload size={28} color="var(--accent)" />
            <h3>Upload New Report</h3>
            <p style={{ color: 'var(--muted)', fontSize: 14, flex: 1 }}>
              Upload a lab report or prescription for instant AI-powered analysis and plain-language explanations.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/patient/upload')}>
              Upload Report <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Latest alerts */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3>Recent Alerts</h3>
            {unread > 0 && <span className="badge badge-critical">{unread} new</span>}
          </div>
          {alerts.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 0' }}>
              <CheckCircle size={32} />
              <p>No alerts yet</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {alerts.slice(0, 3).map(a => (
                <div key={a.id} style={{ display: 'flex', gap: 10, padding: '10px 12px', background: 'var(--surface2)', borderRadius: 8, fontSize: 13 }}>
                  <AlertCircle size={14} color={a.severity === 'CRITICAL' ? 'var(--critical)' : 'var(--warning)'} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{a.message}</span>
                </div>
              ))}
              {alerts.length > 3 && (
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/patient/alerts')} style={{ width: '100%', justifyContent: 'center' }}>
                  View all {alerts.length} alerts
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent reports */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3>Report History</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/patient/results')}>View All</button>
        </div>
        {reports.length === 0 ? (
          <div className="empty-state">
            <Activity size={40} />
            <h3>No reports yet</h3>
            <p>Upload your first medical report to see your health data here.</p>
            <button className="btn btn-primary" onClick={() => navigate('/patient/upload')}>Upload Now</button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th><th>Type</th><th>Risk Level</th><th>Parameters Found</th>
              </tr>
            </thead>
            <tbody>
              {reports.slice(0, 5).map(r => (
                <tr key={r.id} style={{ cursor: 'pointer' }}>
                  <td style={{ color: 'var(--muted)', fontSize: 13 }}>
                    {r.uploadDate?.toDate?.()?.toLocaleDateString() || 'Just now'}
                  </td>
                  <td><span className="tag">{r.reportType || 'Unknown'}</span></td>
                  <td>
                    <span className={`badge badge-${r.riskLevel === 'Low' ? 'success' : r.riskLevel === 'High' ? 'critical' : 'warning'}`}>
                      {r.riskLevel || '—'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--muted)', fontSize: 13 }}>
                    {Object.keys(r.extractedParameters || {}).length} values
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
