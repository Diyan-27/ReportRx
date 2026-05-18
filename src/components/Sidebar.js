// src/components/Sidebar.js
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard, Upload, Bell, TrendingUp, Calendar,
  Users, FileText, Shield, LogOut, Activity, Heart
} from 'lucide-react';

const doctorNav = [
  { to: '/doctor',          icon: LayoutDashboard, label: 'Dashboard'   },
  { to: '/doctor/patients', icon: Users,           label: 'Patients'    },
  { to: '/doctor/alerts',   icon: Bell,            label: 'Alerts'      },
  { to: '/doctor/reports',  icon: FileText,        label: 'Reports'     },
];

const patientNav = [
  { to: '/patient',          icon: LayoutDashboard, label: 'Dashboard'    },
  { to: '/patient/upload',   icon: Upload,          label: 'Upload Report'},
  { to: '/patient/results',  icon: Activity,        label: 'My Results'   },
  { to: '/patient/trends',   icon: TrendingUp,      label: 'Trends'       },
  { to: '/patient/followups',icon: Calendar,        label: 'Follow-Ups'   },
  { to: '/patient/alerts',   icon: Bell,            label: 'Alerts'       },
];

export default function Sidebar() {
  const { userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const isDoctor = userProfile?.role === 'doctor';
  const nav = isDoctor ? doctorNav : patientNav;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <nav className="sidebar">
      {/* Logo */}
      <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, #4B9EFF, #7B61FF)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Heart size={18} color="#fff" fill="#fff" />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16, letterSpacing: '-0.5px' }}>
              Report<span style={{ color: 'var(--accent)' }}>Rx</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Clinical AI Platform
            </div>
          </div>
        </div>
      </div>

      {/* Role badge */}
      <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'var(--surface2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid var(--border2)',
            fontSize: 13, fontWeight: 700, color: 'var(--accent)'
          }}>
            {userProfile?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{userProfile?.name || 'User'}</div>
            <div className={`badge ${isDoctor ? 'badge-info' : 'badge-success'}`} style={{ fontSize: 10, padding: '2px 8px' }}>
              {isDoctor ? <Shield size={10} /> : <Heart size={10} />}
              {isDoctor ? 'Doctor' : 'Patient'}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', padding: '0 8px', marginBottom: 6 }}>
          Navigation
        </div>
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/doctor' || to === '/patient'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 12px',
              borderRadius: 8,
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: 500,
              color: isActive ? 'var(--accent)' : 'var(--muted)',
              background: isActive ? 'rgba(75,158,255,0.1)' : 'transparent',
              border: isActive ? '1px solid rgba(75,158,255,0.2)' : '1px solid transparent',
              transition: 'all 0.15s'
            })}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </div>

      {/* Logout */}
      <div style={{ padding: '12px 12px 20px' }}>
        <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
          <LogOut size={15} />
          Sign Out
        </button>
      </div>
    </nav>
  );
}
