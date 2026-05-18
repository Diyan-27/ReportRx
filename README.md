# 🏥 ReportRx — Clinical Intelligence Platform

> AI-powered clinical decision support + patient medical report understanding.
> Upload one report → get doctor insights + patient explanations simultaneously.

---

## ⚡ Quick Start (5 steps)

### Step 1 — Clone & Install

```bash
cd reportrx
npm install
```

### Step 2 — Set Up Firebase (free tier)

1. Go to **https://console.firebase.google.com**
2. Click **"Add project"** → name it `reportrx` → Create
3. In the left sidebar → **Build** → **Authentication**
   - Click **Get started** → **Email/Password** → Enable → Save
4. In the left sidebar → **Build** → **Firestore Database**
   - Click **Create database** → **Start in test mode** → Choose your region → Enable
5. In the left sidebar → **Build** → **Storage**
   - Click **Get started** → **Start in test mode** → Done
6. In **Project Overview** → Click **</>** (Web) → Register app (name: `reportrx-web`)
7. **Copy** the `firebaseConfig` object shown

### Step 3 — Add Firebase Config

Open `src/firebase.js` and replace the placeholder values:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",          // from Firebase console
  authDomain: "reportrx.firebaseapp.com",
  projectId: "reportrx",
  storageBucket: "reportrx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

### Step 4 — Deploy Firestore Rules

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # select existing project "reportrx"
firebase deploy --only firestore:rules
```

### Step 5 — Run the App

```bash
npm start
```

App opens at **http://localhost:3000**

---

## 🗂️ Project Structure

```
reportrx/
├── public/
│   └── index.html
├── src/
│   ├── contexts/
│   │   └── AuthContext.js        ← Firebase Auth + user profile
│   ├── components/
│   │   ├── Sidebar.js            ← Navigation sidebar
│   │   └── ProtectedRoute.js     ← Role-based route guard
│   ├── pages/
│   │   ├── AuthPage.js           ← Login + Register
│   │   ├── patient/
│   │   │   ├── PatientDashboard.js
│   │   │   ├── UploadPage.js     ← Tesseract OCR + manual entry
│   │   │   ├── ResultsPage.js    ← Plain-language explanations
│   │   │   ├── TrendsPage.js     ← Recharts trend visualization
│   │   │   ├── AlertsPage.js     ← Clinical alerts
│   │   │   └── FollowUpsPage.js  ← Follow-up checklist
│   │   └── doctor/
│   │       ├── DoctorDashboard.js
│   │       ├── PatientsPage.js
│   │       ├── DoctorAlertsPage.js
│   │       └── DoctorReportsPage.js
│   ├── utils/
│   │   ├── clinicalEngine.js     ← Risk scoring, alerts, explanations
│   │   ├── ocrEngine.js          ← Tesseract.js OCR processing
│   │   └── firebaseService.js    ← All Firestore operations
│   ├── styles/
│   │   └── global.css            ← Design system
│   ├── firebase.js               ← Firebase config
│   └── App.js                    ← Router + layout
├── firestore.rules               ← Security rules
└── package.json
```

---

## 🧠 How It Works

### OCR Pipeline
1. User uploads image/PDF of lab report
2. `Tesseract.js` runs OCR in-browser (no server needed)
3. Synonym dictionary extracts medical parameters (Hemoglobin, Glucose, etc.)
4. Blood pressure extracted from pattern matching
5. Common drug names detected in text

### Clinical Decision Engine
- **Risk Score**: Age, cholesterol, glucose, BP, smoking → 0–10 score
- **Alerts**: Abnormal lab values → ranked by severity (CRITICAL → WARNING)
- **Drug Interactions**: Local JSON database of 7+ known interactions
- **Missing Tests**: e.g., diabetic patient without HbA1c
- **Patient Explanations**: Plain English per parameter with actionable advice

### Firebase Collections
- `users` — profiles with role (doctor/patient)
- `reports` — uploaded reports with extracted parameters
- `alerts` — generated clinical alerts
- `followups` — recommended follow-up actions

---

## 👤 User Roles

| Feature | Patient | Doctor |
|---------|---------|--------|
| Upload reports | ✅ | — |
| View own results | ✅ | — |
| View all patients | — | ✅ |
| View all reports | — | ✅ |
| View all alerts | — | ✅ |
| Trends over time | ✅ | — |
| Follow-up checklist | ✅ | — |

---

## 🧪 Testing the System

1. Register as **Patient** → Upload a real lab report image
2. Register as **Doctor** (different email, select Doctor role)
3. Log in as Doctor → see patient data in Patients & Reports tabs
4. Log back in as Patient → check Alerts, Results, Trends

### Manual Entry Test Values
Use these to trigger interesting alerts:
- Glucose: `145` (high, triggers missing HbA1c alert)
- Cholesterol: `240` (high)
- Hemoglobin: `9.5` (low)
- TSH: `6.2` (high)
- Age: `55`, Smoking: ✅ → High risk score

---

## 🔒 Security

- JWT via Firebase Auth (automatic)
- bcrypt handled by Firebase (passwords never stored plaintext)
- Firestore rules: patients see only their own data
- File uploads: scoped per user ID in Firebase Storage

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| firebase | Auth, Firestore, Storage |
| tesseract.js | In-browser OCR |
| recharts | Trend charts |
| react-router-dom | Client-side routing |
| lucide-react | Icons |

All free tier — no paid APIs required.

---

## 🚀 Next Steps (Backend)

To add a Node.js backend:
1. `mkdir backend && cd backend && npm init -y`
2. `npm install express cors multer firebase-admin tesseract.js`
3. Use `firebase-admin` with service account key from Firebase Console

The React frontend is already designed to be backend-agnostic — all Firebase calls can be proxied through Express by replacing `firebaseService.js` calls with `axios` calls to your API.
