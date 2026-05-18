// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute, AppShell } from './components/ProtectedRoute';
import './styles/global.css';

// Pages
import { useNavigate } from 'react-router-dom';
import AuthPage            from './pages/AuthPage';
import PatientDashboard    from './pages/patient/PatientDashboard';
import UploadPage          from './pages/patient/UploadPage';
import ResultsPage         from './pages/patient/ResultsPage';
import TrendsPage          from './pages/patient/TrendsPage';
import AlertsPage          from './pages/patient/AlertsPage';
import FollowUpsPage       from './pages/patient/FollowUpsPage';
import DoctorDashboard     from './pages/doctor/DoctorDashboard';
import PatientsPage        from './pages/doctor/PatientsPage';
import DoctorAlertsPage    from './pages/doctor/DoctorAlertsPage';
import DoctorReportsPage   from './pages/doctor/DoctorReportsPage';

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="home-wrapper">

      {/* NAVBAR */}
      <header className="home-navbar">
        <div className="container nav-inner">
          <div className="brand">REPORTRX</div>
          <nav className="nav-menu">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section id="home" className="hero-section">
        <div className="container hero-grid">

          {/* LEFT */}
          <div className="hero-left">
            <span className="badge">Clinical Intelligence</span>
            <h1>Clinical Decision Support Platform</h1>

            <p>
              REPORTRX helps patients understand their medical reports and enables
              doctors to provide accurate clinical insights using modern healthcare technology.
            </p>

            <div className="card-row">

              <div className="login-card">
                <div className="icon">🧑‍⚕️</div>
                <h3>Patient</h3>
                <span>Login / Register</span>
                <button onClick={() => navigate('/login')}>Sign in →</button>
              </div>

              <div className="login-card">
                <div className="icon">👨‍⚕️</div>
                <h3>Doctor</h3>
                <span>Login / Register</span>
                <button onClick={() => navigate('/login')}>Sign in →</button>
              </div>

            </div>
          </div>

          {/* RIGHT INFO BOX */}
          <div className="hero-right">
            <h3>Intelligent Analysis</h3>
            <p>
              AI-assisted interpretation of medical reports, risk alerts and clinical guidance.
            </p>
            <div className="stats">
              <div>✔ 5k+ Reports</div>
              <div>✔ 200+ Doctors</div>
            </div>
          </div>

        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="about-section">
        <div className="container">
          <h2>About Us</h2>
          <p>
            REPORTRX is a digital healthcare platform designed to bridge the gap
            between medical professionals and patients by providing easy-to-understand
            medical insights and personalized healthcare recommendations.
          </p>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="services-section">
        <div className="container">
          <h2>Explore Our Services</h2>

          <div className="services-grid">

            <div className="service-card">
              <div className="service-icon">📄</div>
              <h3>Report Analysis</h3>
              <p>AI-powered lab report understanding.</p>
            </div>

            <div className="service-card">
              <div className="service-icon">🩺</div>
              <h3>Doctor Consultation</h3>
              <p>Connect with verified professionals.</p>
            </div>

            <div className="service-card">
              <div className="service-icon">❤️</div>
              <h3>Health Monitoring</h3>
              <p>Track health & receive recommendations.</p>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="contact" className="footer">
        <div className="container footer-grid">

          <div>
            <h4>Contact</h4>
            <p>support@reportrx.com</p>
            <p>+91 9876543210</p>
          </div>

          <div>
            <h4>Careers</h4>
            <p>Join our mission to transform healthcare.</p>
            <p>We're hiring</p>
          </div>

          <div>
            <h4>Appointment</h4>
            <p>Book appointments with professionals.</p>
            <button className="book-btn">Book now</button>
          </div>

        </div>

        <div className="copyright">
          © 2026 REPORTRX — Healthcare · Intelligence · Trust
        </div>
      </footer>

    </div>
  );
}

function RootRedirect() {
  const { currentUser, userProfile } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (userProfile?.role === 'doctor') return <Navigate to="/doctor" replace />;
  return <Navigate to="/patient" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          <Route path="/home" element={<HomePage />} />

          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<AuthPage />} />
          {/* Patient routes */}
          <Route path="/patient" element={
            <ProtectedRoute role="patient">
              <AppShell><PatientDashboard /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/patient/upload" element={
            <ProtectedRoute role="patient">
              <AppShell><UploadPage /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/patient/results" element={
            <ProtectedRoute role="patient">
              <AppShell><ResultsPage /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/patient/trends" element={
            <ProtectedRoute role="patient">
              <AppShell><TrendsPage /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/patient/alerts" element={
            <ProtectedRoute role="patient">
              <AppShell><AlertsPage /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/patient/followups" element={
            <ProtectedRoute role="patient">
              <AppShell><FollowUpsPage /></AppShell>
            </ProtectedRoute>
          } />

          {/* Doctor routes */}
          <Route path="/doctor" element={
            <ProtectedRoute role="doctor">
              <AppShell><DoctorDashboard /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/doctor/patients" element={
            <ProtectedRoute role="doctor">
              <AppShell><PatientsPage /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/doctor/alerts" element={
            <ProtectedRoute role="doctor">
              <AppShell><DoctorAlertsPage /></AppShell>
            </ProtectedRoute>
          } />
          <Route path="/doctor/reports" element={
            <ProtectedRoute role="doctor">
              <AppShell><DoctorReportsPage /></AppShell>
            </ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}