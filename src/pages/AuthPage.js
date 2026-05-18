// src/pages/AuthPage.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Heart, Mail, Lock, User, Stethoscope, AlertCircle } from 'lucide-react';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  function update(key, val) { setForm(f => ({ ...f, [key]: val })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') {
        const cred = await login(form.email, form.password);
        // Navigate based on role — wait for profile to load
        navigate(form.email.includes('doctor') ? '/doctor' : '/patient');
      } else {
        await register(form.email, form.password, form.name, form.role);
        navigate(form.role === 'doctor' ? '/doctor' : '/patient');
      }
    } catch (err) {
      const msgs = {
        'auth/user-not-found':  'No account found with this email.',
        'auth/wrong-password':  'Incorrect password.',
        'auth/email-already-in-use': 'Email already registered.',
        'auth/weak-password':   'Password must be at least 6 characters.',
        'auth/invalid-email':   'Please enter a valid email address.'
      };
      setError(msgs[err.code] || err.message);
    }
    setLoading(false);
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background decoration */}
      <div style={{
        position: 'absolute', top: '-20%', right: '-10%',
        width: 600, height: 600,
        background: 'radial-gradient(circle, rgba(75,158,255,0.06) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute', bottom: '-20%', left: '-10%',
        width: 500, height: 500,
        background: 'radial-gradient(circle, rgba(123,97,255,0.06) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 60, height: 60, borderRadius: 16, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #4B9EFF, #7B61FF)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(75,158,255,0.3)'
          }}>
            <Heart size={28} color="#fff" fill="#fff" />
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: 4 }}>
            Report<span style={{ color: 'var(--accent)' }}>Rx</span>
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: 14 }}>
            {mode === 'login' ? 'Sign in to your clinical dashboard' : 'Create your account to get started'}
          </p>
        </div>

        {/* Card */}
        <div className="card card-lg">
          {/* Mode tabs */}
          <div style={{ display: 'flex', background: 'var(--surface2)', borderRadius: 8, padding: 4, marginBottom: 24, border: '1px solid var(--border)' }}>
            {['login', 'register'].map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(''); }}
                style={{
                  flex: 1, padding: '8px 0', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600,
                  transition: 'all 0.2s',
                  background: mode === m ? 'var(--accent)' : 'transparent',
                  color: mode === m ? '#fff' : 'var(--muted)'
                }}
              >
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input className="form-input" style={{ paddingLeft: 38 }} placeholder="Dr. Jane Smith"
                    value={form.name} onChange={e => update('name', e.target.value)} required />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                <input className="form-input" style={{ paddingLeft: 38 }} type="email" placeholder="you@example.com"
                  value={form.email} onChange={e => update('email', e.target.value)} required />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                <input className="form-input" style={{ paddingLeft: 38 }} type="password" placeholder="••••••••"
                  value={form.password} onChange={e => update('password', e.target.value)} required minLength={6} />
              </div>
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label">I am a</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {[
                    { value: 'patient', icon: Heart, label: 'Patient' },
                    { value: 'doctor', icon: Stethoscope, label: 'Doctor' }
                  ].map(({ value, icon: Icon, label }) => (
                    <button
                      key={value} type="button"
                      onClick={() => update('role', value)}
                      style={{
                        flex: 1, padding: '12px', borderRadius: 8, cursor: 'pointer',
                        border: `1px solid ${form.role === value ? 'var(--accent)' : 'var(--border2)'}`,
                        background: form.role === value ? 'rgba(75,158,255,0.1)' : 'var(--surface2)',
                        color: form.role === value ? 'var(--accent)' : 'var(--muted)',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                        transition: 'all 0.2s', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 13
                      }}
                    >
                      <Icon size={20} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, color: 'var(--danger)', fontSize: 13 }}>
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ marginTop: 4, justifyContent: 'center' }}>
              {loading ? <span className="spinner" style={{ width: 18, height: 18 }} /> : null}
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Demo credentials */}
          
        </div>
      </div>
    </div>
  );
}
