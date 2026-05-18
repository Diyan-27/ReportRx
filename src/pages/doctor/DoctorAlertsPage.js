// src/pages/doctor/DoctorAlertsPage.js
import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { getAllPatients, markAlertRead } from '../../utils/firebaseService';
import { AlertCircle, CheckCircle } from 'lucide-react';

export default function DoctorAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [patientsMap, setPatientsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // 🔹 Fetch alerts
      const alertsQuery = query(
        collection(db, 'alerts'),
        orderBy('timestamp', 'desc')
      );
      const alertSnap = await getDocs(alertsQuery);
      const alertList = alertSnap.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      // 🔹 Fetch all patients (users collection)
      const patients = await getAllPatients();

      // Create UID → Name map
      const map = {};
      patients.forEach(p => {
        map[p.id] = p.name || p.displayName || p.email || 'Unknown Patient';
      });

      setPatientsMap(map);
      setAlerts(alertList);
    } catch (err) {
      console.error("Doctor alerts load error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRead = async (alertId) => {
    try {
      await markAlertRead(alertId);

      // instant UI update
      setAlerts(prev =>
        prev.map(a =>
          a.id === alertId ? { ...a, readStatus: true } : a
        )
      );
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  };

  const filtered =
    filter === 'all'
      ? alerts
      : filter === 'unread'
      ? alerts.filter(a => !a.readStatus)
      : alerts.filter(a => a.severity === filter);

  const total = alerts.length;
  const critical = alerts.filter(a => a.severity === 'CRITICAL').length;
  const unread = alerts.filter(a => !a.readStatus).length;

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2>System Alerts</h2>
        <p style={{ color: 'var(--muted)' }}>
          {critical} critical alerts across all patients
        </p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        <StatCard label="TOTAL" value={total} color="#3b82f6" />
        <StatCard label="CRITICAL" value={critical} color="#ef4444" />
        <StatCard label="UNREAD" value={unread} color="#f59e0b" />
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        {['all', 'CRITICAL', 'unread'].map(f => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(f)}
          >
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Alerts List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map(alert => {
          const patientName =
            patientsMap[alert.userId] || 'Loading...';

          return (
            <div
              key={alert.id}
              className="card"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 18,
                borderLeft: `4px solid ${
                  alert.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'
                }`,
                opacity: alert.readStatus ? 0.7 : 1
              }}
            >
              <div>
                <div style={{ display: 'flex', gap: 10, marginBottom: 6 }}>
                  <span className="badge badge-warning">
                    {alert.severity}
                  </span>
                  <span className="tag">
                    {alert.type?.replace('_', ' ')}
                  </span>
                  {/* 🔥 FIX: SHOW PATIENT NAME INSTEAD OF UID */}
                  <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                    Patient: <b>{patientName}</b>
                  </span>
                </div>

                <div style={{ fontSize: 15 }}>
                  {alert.message}
                </div>

                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  {alert.timestamp?.toDate?.()?.toLocaleString() || 'Recently'}
                </div>
              </div>

              {!alert.readStatus && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleRead(alert.id)}
                >
                  Mark read
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div
      className="card"
      style={{
        flex: 1,
        textAlign: 'center',
        padding: 24
      }}
    >
      <div style={{ fontSize: 40, fontWeight: 800, color }}>
        {value}
      </div>
      <div style={{ color: 'var(--muted)', marginTop: 6 }}>
        {label}
      </div>
    </div>
  );
}