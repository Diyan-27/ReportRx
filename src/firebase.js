// src/firebase.js
// ============================================================
// FIREBASE SETUP INSTRUCTIONS
// ============================================================
// 1. Go to https://console.firebase.google.com
// 2. Click "Add project" → name it "reportrx"
// 3. Disable Google Analytics (optional) → Create project
// 4. In Project Overview → click "</>" (Web app) → Register app
// 5. Copy the firebaseConfig object below and replace the values
// 6. In Firebase Console → Build → Authentication
//    → Sign-in method → Enable "Email/Password"
// 7. In Firebase Console → Build → Firestore Database
//    → Create database → Start in test mode → Choose region
// 8. In Firebase Console → Build → Storage
//    → Get started → Start in test mode
// ============================================================

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging } from 'firebase/messaging';

// 🔴 REPLACE THESE WITH YOUR FIREBASE PROJECT VALUES
const firebaseConfig = {
  apiKey: "AIzaSyCj60C9eQdMUZXUYOb3B0OkK6m83pRcUCs",
  authDomain: "reportrx-cf032.firebaseapp.com",
  projectId: "reportrx-cf032",
  storageBucket: "reportrx-cf032.appspot.com",
  messagingSenderId: "898820067422",
  appId: "1:898820067422:web:7e6df7314048936dd1a4cf",
  measurementId: "G-2EZPT7KSZV"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export let messaging = null;

// Messaging only works in supported browsers
try {
  messaging = getMessaging(app);
} catch (e) {
  console.log('Firebase Messaging not supported in this environment');
}

export default app;
