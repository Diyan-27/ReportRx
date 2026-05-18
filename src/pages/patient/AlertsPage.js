// src/pages/patient/AlertsPage.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserAlerts, markAlertRead } from '../../utils/firebaseService';
import { Bell, AlertCircle, CheckCircle, Activity, Pill, TestTube } from 'lucide-react';

const TYPE_ICONS = {
  LAB_ABNORMAL: TestTube,
  DRUG_INTERACTION: Pill,
  MISSING_TEST: TestTube,
  ADHERENCE_RISK: Activity,
  DEFAULT: AlertCircle
};

const SEV_BADGE = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-critical',
  WARNING: 'badge-warning',
  MEDIUM: 'badge-medium'
};

export default function AlertsPage() {
  const { currentUser } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!currentUser) return;

    const loadAlerts = async () => {
      setLoading(true);
      try {
        const a = await getUserAlerts(currentUser.uid);
        setAlerts(a);
      } catch (err) {
        console.error('Failed to load alerts:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAlerts();
  }, [currentUser]);

  // 🔥 FIX 1: Properly update UI after marking read
  const handleRead = async (alertId) => {
    try {
      if (!alertId || alertId.startsWith("param-")) {
        console.warn("Invalid Firestore alert ID:", alertId);
        return;
      }

      // Optimistic UI update (instant feedback)
      setAlerts(prev =>
        prev.map(a =>
          a.id === alertId ? { ...a, readStatus: true } : a
        )
      );

      const success = await markAlertRead(alertId);

      if (!success) {
        // rollback if failed
        setAlerts(prev =>
          prev.map(a =>
            a.id === alertId ? { ...a, readStatus: false } : a
          )
        );
      }

    } catch (err) {
      console.error("Mark read failed:", err);
    }
  };

  // 🔥 FIX 2: Proper "Mark all read"
  const handleMarkAllRead = async () => {
    const unreadAlerts = alerts.filter(a => !a.readStatus && !a.id.startsWith("param-"));

    if (unreadAlerts.length === 0) return;

    // Optimistic UI update first
    setAlerts(prev =>
      prev.map(a => ({ ...a, readStatus: true }))
    );

    try {
      await Promise.all(
        unreadAlerts.map(a => markAlertRead(a.id))
      );
    } catch (err) {
      console.error("Mark all read failed:", err);
    }
  };

  const filtered =
    filter === 'all'
      ? alerts
      : filter === 'unread'
      ? alerts.filter(a => !a.readStatus)
      : alerts.filter(a => a.severity === filter);

  const unreadCount = alerts.filter(a => !a.readStatus).length;

  if (loading)
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2>Clinical Alerts</h2>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>
            {unreadCount > 0
              ? `${unreadCount} unread alert${unreadCount > 1 ? 's' : ''} require your attention.`
              : 'All caught up!'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleMarkAllRead}
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {['all', 'unread', 'CRITICAL', 'WARNING'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
            style={{ textTransform: 'capitalize' }}
          >
            {f === 'all'
              ? `All (${alerts.length})`
              : f === 'unread'
              ? `Unread (${unreadCount})`
              : f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <CheckCircle size={48} />
            <h3>No alerts</h3>
            <p>No alerts match the current filter.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(alert => {
            const Icon = TYPE_ICONS[alert.type] || TYPE_ICONS.DEFAULT;

            return (
              <div
                key={alert.id} // ✅ Correct unique key
                style={{
                  display: 'flex',
                  gap: 16,
                  padding: '16px 20px',
                  background: alert.readStatus ? 'var(--surface)' : 'var(--surface2)',
                  border: `1px solid ${alert.readStatus ? 'var(--border)' : 'var(--border2)'}`,
                  borderLeft: `3px solid ${
                    alert.severity === 'CRITICAL' || alert.severity === 'HIGH'
                      ? 'var(--critical)'
                      : 'var(--warning)'
                  }`,
                  borderRadius: 10,
                  opacity: alert.readStatus ? 0.7 : 1,
                  transition: 'all 0.2s'
                }}
              >
                <Icon
                  size={18}
                  color={
                    alert.severity === 'CRITICAL' || alert.severity === 'HIGH'
                      ? 'var(--critical)'
                      : 'var(--warning)'
                  }
                  style={{ flexShrink: 0, marginTop: 2 }}
                />

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                    <span className={`badge ${SEV_BADGE[alert.severity] || 'badge-info'}`}>
                      {alert.severity}
                    </span>
                    <span className="tag" style={{ fontSize: 11 }}>
                      {alert.type?.replace(/_/g, ' ')}
                    </span>
                    {!alert.readStatus && (
                      <span className="badge badge-info">New</span>
                    )}
                  </div>

                  <div style={{ fontSize: 14, marginBottom: 4 }}>
                    {alert.message}
                  </div>

                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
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
      )}
    </div>
  );
}