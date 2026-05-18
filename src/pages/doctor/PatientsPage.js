// src/pages/doctor/PatientsPage.js
import React, { useEffect, useState } from 'react';
import { getAllPatients, getUserReports, getUserAlerts } from '../../utils/firebaseService';
import { Users, Search, ChevronRight, Activity } from 'lucide-react';

export default function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [enriched, setEnriched] = useState([]);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    getAllPatients().then(async pts => {
      setPatients(pts);
      // Enrich with latest report data
      const data = await Promise.all(
        pts.map(async p => {
          const [reports, alerts] = await Promise.all([
            getUserReports(p.userId || p.id),
            getUserAlerts(p.userId || p.id)
          ]);
          return {
            ...p,
            reportCount: reports.length,
            latestRisk:  reports[0]?.riskLevel || '—',
            alertCount:  alerts.filter(a => !a.readStatus).length
          };
        })
      );
      setEnriched(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const filtered = enriched.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h2>Patient List</h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>{patients.length} registered patients</p>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 20, maxWidth: 400 }}>
        <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
        <input className="form-input" style={{ paddingLeft: 38 }} placeholder="Search by name or email…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Users size={48} />
            <h3>No patients found</h3>
            <p>Patients will appear here once they register.</p>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Reports</th>
                <th>Latest Risk</th>
                <th>Unread Alerts</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%',
                        background: 'var(--surface2)', border: '1px solid var(--border2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 13, color: 'var(--accent)'
                      }}>
                        {p.name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{p.reportCount} report{p.reportCount !== 1 ? 's' : ''}</td>
                  <td>
                    {p.latestRisk !== '—' ? (
                      <span className={`badge badge-${p.latestRisk === 'Low' ? 'success' : p.latestRisk === 'High' ? 'critical' : 'warning'}`}>
                        {p.latestRisk}
                      </span>
                    ) : <span style={{ color: 'var(--muted)', fontSize: 13 }}>—</span>}
                  </td>
                  <td>
                    {p.alertCount > 0 ? (
                      <span className="badge badge-critical">{p.alertCount} new</span>
                    ) : <span style={{ color: 'var(--muted)', fontSize: 13 }}>None</span>}
                  </td>
                  <td>
                    <ChevronRight size={16} color="var(--muted)" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
