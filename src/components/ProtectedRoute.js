// src/components/ProtectedRoute.js
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children, role }) {
  const { currentUser, userProfile } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (role && userProfile?.role !== role) {
    return <Navigate to={userProfile?.role === 'doctor' ? '/doctor' : '/patient'} replace />;
  }
  return children;
}

export function AppShell({ children }) {
  const Sidebar = require('./Sidebar').default;
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
