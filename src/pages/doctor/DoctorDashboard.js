// src/pages/doctor/DoctorDashboard.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAllPatients, getUserAlerts } from '../../utils/firebaseService';
import { collection, query, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase';
import { Users, Bell, Activity, AlertCircle, TrendingUp, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function DoctorDashboard() {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients]     = useState([]);
  const [recentReports, setReports] = useState([]);
  const [criticalAlerts, setCritical] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [pts] = await Promise.all([getAllPatients()]);
      setPatients(pts);

      // Get recent reports across all patients
      const q = query(collection(db, 'reports'), orderBy('uploadDate', 'desc'), limit(10));
      const snap = await getDocs(q);
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));

      // Get critical alerts
      const aq = query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(20));
      const asnap = await getDocs(aq);
      const allAlerts = asnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCritical(allAlerts.filter(a => a.severity === 'CRITICAL' || a.severity === 'HIGH'));

      setLoading(false);
    }
    load().catch(() => setLoading(false));
  }, []);

  const highRiskPts = recentReports.filter(r => r.riskLevel === 'High').length;

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h2>Clinical Overview</h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>
          Welcome back, <strong>Dr. {userProfile?.name?.split(' ').slice(-1)[0] || 'Doctor'}.</strong>
          {criticalAlerts.length > 0 ? ` ${criticalAlerts.length} critical alert${criticalAlerts.length > 1 ? 's' : ''} require your attention.` : ' All looks good.'}
        </p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Patients', value: patients.length, icon: Users, color: 'var(--accent)' },
          { label: 'Critical Alerts', value: criticalAlerts.length, icon: Bell, color: criticalAlerts.length > 0 ? 'var(--danger)' : 'var(--success)' },
          { label: 'Recent Reports', value: recentReports.length, icon: Activity, color: 'var(--accent2)' },
          { label: 'High Risk Patients', value: highRiskPts, icon: TrendingUp, color: highRiskPts > 0 ? 'var(--warning)' : 'var(--success)' }
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <Icon size={20} color={color} />
            <div className="stat-value" style={{ color }}>{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        {/* Critical alerts */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3>Critical Alerts</h3>
            {criticalAlerts.length > 0 && <span className="badge badge-critical">{criticalAlerts.length}</span>}
          </div>
          {criticalAlerts.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 0' }}>
              <Activity size={32} />
              <p>No critical alerts</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {criticalAlerts.slice(0, 5).map(a => (
                <div key={a.id} className={`alert-item ${a.severity}`}>
                  <AlertCircle size={14} color={a.severity === 'CRITICAL' ? 'var(--critical)' : 'var(--danger)'} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>{a.type?.replace(/_/g, ' ')}</div>
                    <div style={{ fontSize: 13 }}>{a.message}</div>
                  </div>
                </div>
              ))}
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/doctor/alerts')} style={{ width: '100%', justifyContent: 'center' }}>
                View all alerts <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>

        {/* Recent reports */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3>Recent Reports</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/doctor/reports')}>View all</button>
          </div>
          {recentReports.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 0' }}>
              <Activity size={32} />
              <p>No reports yet</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Patient ID</th><th>Risk</th><th>Date</th></tr>
              </thead>
              <tbody>
                {recentReports.slice(0, 6).map(r => (
                  <tr key={r.id}>
                    <td style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'monospace' }}>{r.userId?.slice(0, 8)}…</td>
                    <td>
                      <span className={`badge badge-${r.riskLevel === 'Low' ? 'success' : r.riskLevel === 'High' ? 'critical' : 'warning'}`}>
                        {r.riskLevel || '—'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {r.uploadDate?.toDate?.()?.toLocaleDateString() || 'Recent'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
