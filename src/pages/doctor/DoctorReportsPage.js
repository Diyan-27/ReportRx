// src/pages/doctor/DoctorReportsPage.js
import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { FileText, Search, ExternalLink } from 'lucide-react';

export default function DoctorReportsPage() {
  const [reports, setReports] = useState([]);
  const [patientsMap, setPatientsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        // 🔹 Fetch all reports
        const reportsQuery = query(
          collection(db, 'reports'),
          orderBy('uploadDate', 'desc')
        );
        const reportsSnap = await getDocs(reportsQuery);
        const reportsData = reportsSnap.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));

        // 🔹 Fetch all users (patients)
        const usersSnap = await getDocs(collection(db, 'users'));
        const map = {};

        usersSnap.forEach(docSnap => {
          const data = docSnap.data();
          // assuming patient name stored as "name"
          map[docSnap.id] = data.name || data.displayName || 'Unknown Patient';
        });

        setPatientsMap(map);
        setReports(reportsData);
      } catch (err) {
        console.error("DoctorReports fetch error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const filtered = reports.filter(r =>
    r.userId?.toLowerCase().includes(search.toLowerCase()) ||
    r.riskLevel?.toLowerCase().includes(search.toLowerCase()) ||
    (patientsMap[r.userId] || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h2>All Reports</h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>
          {reports.length} reports across all patients
        </p>
      </div>

      <div style={{ position: 'relative', marginBottom: 20, maxWidth: 400 }}>
        <Search
          size={15}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--muted)'
          }}
        />
        <input
          className="form-input"
          style={{ paddingLeft: 38 }}
          placeholder="Search by patient name, ID or risk level…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: 20 }}>
        {/* Report list */}
        <div style={{ flex: 1 }}>
          {filtered.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <FileText size={48} />
                <h3>No reports</h3>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Type</th>
                    <th>Risk</th>
                    <th>Params</th>
                    <th>Date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(r => {
                    const patientName = patientsMap[r.userId] || 'Unknown Patient';

                    return (
                      <tr
                        key={r.id}
                        style={{
                          cursor: 'pointer',
                          background:
                            selected?.id === r.id
                              ? 'rgba(75,158,255,0.05)'
                              : ''
                        }}
                        onClick={() => setSelected(r)}
                      >
                        {/* 🔥 UPDATED PATIENT COLUMN (NAME + UID) */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                            <span style={{ fontWeight: 600 }}>
                              {patientName}
                            </span>
                            <span
                              style={{
                                fontSize: 11,
                                fontFamily: 'monospace',
                                color: 'var(--muted)'
                              }}
                            >
                              {r.userId?.slice(0, 10)}…
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className="tag" style={{ fontSize: 11 }}>
                            {r.reportType || 'Unknown'}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`badge badge-${
                              r.riskLevel === 'Low'
                                ? 'success'
                                : r.riskLevel === 'High'
                                ? 'critical'
                                : 'warning'
                            }`}
                          >
                            {r.riskLevel || '—'}
                          </span>
                        </td>

                        <td style={{ fontSize: 13, color: 'var(--muted)' }}>
                          {Object.keys(r.extractedParameters || {}).length}
                        </td>

                        <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {r.uploadDate?.toDate?.()?.toLocaleDateString() || 'Recent'}
                        </td>

                        <td>
                          <ExternalLink size={14} color="var(--muted)" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div style={{ width: 340 }}>
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 16
                }}
              >
                <h3>Report Detail</h3>
                <button
                  className="btn-icon btn btn-secondary"
                  onClick={() => setSelected(null)}
                >
                  ✕
                </button>
              </div>

              {/* 🔥 PATIENT NAME IN DETAIL PANEL */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  marginBottom: 8
                }}
              >
                <span style={{ color: 'var(--muted)' }}>Patient</span>
                <span style={{ fontWeight: 600 }}>
                  {patientsMap[selected.userId] || selected.userId}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--muted)' }}>Risk Score</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color:
                        selected.riskLevel === 'High'
                          ? 'var(--danger)'
                          : selected.riskLevel === 'Low'
                          ? 'var(--success)'
                          : 'var(--warning)'
                    }}
                  >
                    {selected.riskScore} ({selected.riskLevel})
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--muted)' }}>Report Type</span>
                  <span>{selected.reportType}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--muted)' }}>Uploaded</span>
                  <span>
                    {selected.uploadDate?.toDate?.()?.toLocaleString() || 'Recent'}
                  </span>
                </div>

                <hr className="divider" style={{ margin: '8px 0' }} />

                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--muted)',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}
                >
                  Extracted Parameters
                </div>

                {Object.entries(selected.extractedParameters || {}).map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                      padding: '6px 0',
                      borderBottom: '1px solid var(--border)'
                    }}
                  >
                    <span
                      style={{
                        textTransform: 'capitalize',
                        color: 'var(--muted)'
                      }}
                    >
                      {k}
                    </span>
                    <span style={{ fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}