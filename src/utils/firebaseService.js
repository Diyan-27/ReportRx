// src/utils/firebaseService.js
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';

// ─── REPORTS ──────────────────────────────────────────────
export async function uploadReportFile(userId, file) {
  try {
    const storageRef = ref(
      storage,
      `reports/${userId}/${Date.now()}_${file.name}`
    );
    const snap = await uploadBytes(storageRef, file);
    return await getDownloadURL(snap.ref);
  } catch (error) {
    console.warn('Storage upload failed (safe fallback):', error.message);
    // Prevent UI from freezing if storage fails (Spark plan / CORS)
    return '';
  }
}

export async function saveReport(userId, reportData) {
  return addDoc(collection(db, 'reports'), {
    userId,
    uploadDate: serverTimestamp(),
    ...reportData
  });
}

export async function getUserReports(userId) {
  const q = query(
    collection(db, 'reports'),
    where('userId', '==', userId),
    orderBy('uploadDate', 'desc')
  );
  const snap = await getDocs(q);

  // ⭐ Always attach real Firestore ID
  return snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));
}

export async function getReport(reportId) {
  const snap = await getDoc(doc(db, 'reports', reportId));
  return snap.exists()
    ? { id: snap.id, ...snap.data() }
    : null;
}

// ─── ALERTS ───────────────────────────────────────────────
export async function saveAlerts(userId, alerts, reportId) {
  try {
    const promises = alerts.map(alert =>
      addDoc(collection(db, 'alerts'), {
        userId,
        reportId,
        timestamp: serverTimestamp(),
        readStatus: false,

        // 🔥 IMPORTANT: remove fake engine IDs before saving
        type: alert.type || 'LAB_ABNORMAL',
        severity: alert.severity || 'WARNING',
        message: alert.message || '',
        parameter: alert.parameter || null,
        value: alert.value ?? null,
        normalRange: alert.normalRange || null
      })
    );

    return Promise.all(promises);
  } catch (error) {
    console.error('Save alerts error:', error);
    return [];
  }
}

export async function getUserAlerts(userId) {
  const q = query(
    collection(db, 'alerts'),
    where('userId', '==', userId),
    orderBy('timestamp', 'desc')
  );

  const snap = await getDocs(q);

  // ⭐ CRITICAL FIX:
  // Use Firestore doc.id (NOT param-glucose etc.)
  return snap.docs.map(docSnap => ({
    id: docSnap.id, // REAL Firestore ID (fixes mark read + duplicate key)
    ...docSnap.data()
  }));
}

export async function markAlertRead(alertId) {
  try {
    if (!alertId) {
      console.error('markAlertRead: Missing alertId');
      return false;
    }

    // 🚨 Extra protection against fake engine IDs
    if (alertId.startsWith('param-')) {
      console.error('Invalid Firestore alert ID:', alertId);
      return false;
    }

    const alertRef = doc(db, 'alerts', alertId);

    await updateDoc(alertRef, {
      readStatus: true,
      updatedAt: serverTimestamp() // (nice for audit)
    });

    return true;
  } catch (error) {
    console.error('Error marking alert as read:', error);
    return false;
  }
}

// ─── FOLLOW-UPS ───────────────────────────────────────────
export async function saveFollowUps(userId, followUps, reportId) {
  try {
    const promises = followUps.map(f =>
      addDoc(collection(db, 'followups'), {
        userId,
        reportId,
        completed: false,
        createdAt: serverTimestamp(),
        reason: f.reason || '',
        dueIn: f.dueIn || ''
      })
    );

    return Promise.all(promises);
  } catch (error) {
    console.error('Save followups error:', error);
    return [];
  }
}

export async function getUserFollowUps(userId) {
  const q = query(
    collection(db, 'followups'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);

  return snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));
}

// ─── TRENDS ───────────────────────────────────────────────
export async function getTrends(userId, parameter) {
  const q = query(
    collection(db, 'reports'),
    where('userId', '==', userId),
    orderBy('uploadDate', 'asc')
  );

  const snap = await getDocs(q);
  const points = [];

  snap.docs.forEach(d => {
    const data = d.data();
    const val = data.extractedParameters?.[parameter];

    if (val != null) {
      points.push({
        date:
          data.uploadDate?.toDate?.()?.toLocaleDateString() || 'N/A',
        value: val
      });
    }
  });

  return points;
}

// ─── ALL PATIENTS (for doctors) ───────────────────────────
export async function getAllPatients() {
  const q = query(
    collection(db, 'users'),
    where('role', '==', 'patient')
  );
  const snap = await getDocs(q);

  return snap.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));
}