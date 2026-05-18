// src/pages/patient/FollowUpsPage.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReports, getUserFollowUps } from '../../utils/firebaseService';
import { getParameterStatus, referenceRanges } from '../../utils/clinicalEngine';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { Brain, AlertTriangle } from 'lucide-react';

export default function FollowUpsPage() {
  const { currentUser, userProfile } = useAuth();
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

  const gender = userProfile?.gender || 'male';

  // 🎨 Dynamic Medical Card Styles
  const getCardStyles = (priority) => {
    switch (priority) {
      case 'High':
        return {
          background: 'linear-gradient(135deg, #fef2f2, #fff1f2)',
          border: '1px solid #fecaca',
          iconBg: 'rgba(239,68,68,0.12)',
          accent: '#ef4444',
          shadow: '0 8px 18px rgba(239,68,68,0.08)'
        };
      case 'Moderate':
        return {
          background: 'linear-gradient(135deg, #fffbeb, #fef3c7)',
          border: '1px solid #fde68a',
          iconBg: 'rgba(245,158,11,0.15)',
          accent: '#f59e0b',
          shadow: '0 8px 18px rgba(245,158,11,0.08)'
        };
      default:
        return {
          background: 'linear-gradient(135deg, #eff6ff, #eef2ff)',
          border: '1px solid #bfdbfe',
          iconBg: 'rgba(59,130,246,0.12)',
          accent: '#3b82f6',
          shadow: '0 8px 18px rgba(59,130,246,0.08)'
        };
    }
  };

  // 🧠 SMART AI FOLLOW-UP GENERATOR (NO DUPLICATES ACROSS REPORTS)
  const generateAIFollowUps = (reports) => {
    const consolidated = new Map();

    reports.forEach((report) => {
      const params = report.extractedParameters || {};

      Object.entries(params).forEach(([key, value]) => {
        if (!referenceRanges[key]) return;

        const { status, label } = getParameterStatus(key, value, gender);
        if (status === 'normal') return;

        const k = key.toLowerCase();
        const mapKey = k; // 🔥 dedupe by medical parameter (NOT report id)

        // If already exists, keep the more critical one
        if (consolidated.has(mapKey)) {
          const existing = consolidated.get(mapKey);
          if (existing.priority === 'High') return;
        }

        const range = referenceRanges[key];
        const unit = range.unit || '';

        let priority = 'Moderate';
        let reason = '';
        let dueIn = '1 month';

        if (k.includes('creatinine')) {
          priority = 'High';
          reason = `Creatinine (${value} ${unit}) is ${label}. Kidney function monitoring is strongly recommended.`;
          dueIn = '2 weeks';
        } 
        else if (k.includes('hba1c') || k.includes('glucose')) {
          priority = 'High';
          reason = `Glucose control is ${label}. Diabetes screening and lifestyle modification are advised.`;
          dueIn = '1 month';
        } 
        else if (k.includes('cholesterol')) {
          priority = 'Moderate';
          reason = `Cholesterol is ${label}. Lipid profile monitoring and dietary management suggested.`;
          dueIn = '1-3 months';
        } 
        else if (k.includes('hemoglobin')) {
          priority = 'Moderate';
          reason = `Hemoglobin (${value} ${unit}) is ${label}. Consider iron-rich diet and clinical evaluation for anemia.`;
          dueIn = '3-4 weeks';
        } 
        else if (k.includes('wbc')) {
          priority = 'High';
          reason = `WBC count is ${label}. Possible infection or inflammation — medical review recommended.`;
          dueIn = '2 weeks';
        } 
        else if (k.includes('tsh')) {
          priority = 'Moderate';
          reason = `TSH levels are ${label}. Thyroid function follow-up is recommended.`;
          dueIn = '1-2 months';
        } 
        else {
          priority = 'Low';
          reason = `${key} is ${label}. Clinical follow-up is advised for further evaluation.`;
          dueIn = '1-2 months';
        }

        consolidated.set(mapKey, {
          id: `ai-${mapKey}`, // 🔥 single ID per condition
          parameter: key,
          value,
          unit,
          title: reason,
          priority,
          dueIn,
          createdAt: report.uploadDate,
          completed: false,
          source: 'ai'
        });
      });
    });

    const priorityOrder = { High: 1, Moderate: 2, Low: 3 };
    return Array.from(consolidated.values()).sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
    );
  };

  useEffect(() => {
    if (!currentUser) return;

    const loadFollowUps = async () => {
      try {
        const reports = await getUserReports(currentUser.uid);
        const aiFollowUps = generateAIFollowUps(reports);

        let manualFollowUps = [];
        try {
          const firestoreData = await getUserFollowUps(currentUser.uid);
          manualFollowUps = firestoreData || [];
        } catch {
          console.warn("Manual follow-ups not found");
        }

        // 🔥 FINAL DEDUPLICATION (AI + Manual)
        const uniqueMap = new Map();
        [...aiFollowUps, ...manualFollowUps].forEach((f) => {
          const key = (f.title || f.reason || '').toLowerCase();
          if (!uniqueMap.has(key)) {
            uniqueMap.set(key, f);
          }
        });

        setFollowUps(Array.from(uniqueMap.values()));
      } catch (err) {
        console.error("Follow-ups load error:", err);
        setFollowUps([]);
      } finally {
        setLoading(false);
      }
    };

    loadFollowUps();
  }, [currentUser, gender]);

  const markDone = async (id, source) => {
    try {
      if (source === 'ai') {
        setFollowUps(prev =>
          prev.map(f => (f.id === id ? { ...f, completed: true } : f))
        );
        return;
      }

      await updateDoc(doc(db, "followups", id), { completed: true });

      setFollowUps(prev =>
        prev.map(f => (f.id === id ? { ...f, completed: true } : f))
      );
    } catch (err) {
      console.error("Mark done failed:", err);
    }
  };

  const pending = followUps.filter(f => !f.completed);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 28, fontWeight: 700 }}>
          Follow-Up Plan
        </h2>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>
          {pending.length} AI-prioritized clinical follow-ups based on your lab analysis.
        </p>
      </div>

      <div
        className="card"
        style={{
          borderRadius: 18,
          padding: 26,
          background: 'var(--surface)',
          boxShadow: '0 10px 24px rgba(0,0,0,0.05)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <Brain size={20} color="#6366f1" />
          <h3 style={{ margin: 0 }}>AI Clinical Follow-Up Recommendations</h3>
        </div>

        {pending.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 50, color: 'var(--muted)' }}>
            🎉 No urgent follow-ups needed. Your health parameters are stable.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {pending.map((f) => {
              const styles = getCardStyles(f.priority);

              return (
                <div
                  key={f.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '20px 22px',
                    borderRadius: 16,
                    border: styles.border,
                    background: styles.background,
                    boxShadow: styles.shadow
                  }}
                >
                  <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: styles.iconBg
                      }}
                    >
                      <AlertTriangle size={22} color={styles.accent} />
                    </div>

                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>
                        {f.title}
                      </div>

                      <div
                        style={{
                          display: 'inline-block',
                          marginTop: 8,
                          padding: '4px 12px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 700,
                          background: styles.accent + '20',
                          color: styles.accent
                        }}
                      >
                        🚨 {f.priority} Priority
                      </div>

                      <div style={{ fontSize: 13, color: '#f59e0b', marginTop: 6 }}>
                        ⏱ Due in {f.dueIn}
                      </div>
                    </div>
                  </div>

                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => markDone(f.id, f.source)}
                    style={{
                      borderRadius: 12,
                      padding: '8px 18px',
                      fontWeight: 600,
                      border: `1px solid ${styles.accent}30`
                    }}
                  >
                    Mark done
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}