import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { Toaster } from 'react-hot-toast';

export default function Login() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    if (!phone || !password) {
      toast.error('Please fill in all fields.');
      return;
    }
    setLoading(true);
    const email = `${phone.trim()}@vidyaprinters.com`;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      toast.error('Invalid mobile number or password.');
      setLoading(false);
      return;
    }

    // Fetch role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (profile?.role === 'client') {
      navigate('/client/dashboard');
    } else {
      navigate('/dashboard');
    }
    setLoading(false);
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--color-bg)' }}
      data-testid="login-page"
    >
      <Toaster position="top-center" />

      {/* Ambient background glow */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)', filter: 'blur(60px)' }}
        />
        <div
          className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #4F46E5 0%, transparent 70%)', filter: 'blur(60px)' }}
        />
      </div>

      <div className="w-full max-w-sm animate-slide-up">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-xl"
            style={{ background: 'var(--gradient-primary)', boxShadow: 'var(--shadow-primary)' }}
          >
            <span className="material-symbols-outlined text-white sz-32 filled">print</span>
          </div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            Vidya Printers
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-sub)' }}>
            Enterprise ERP Portal
          </p>
        </div>

        {/* Form Card */}
        <div
          className="rounded-2xl p-6 shadow-xl"
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <h2
            className="text-base font-semibold mb-5"
            style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            Sign In
          </h2>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Mobile Number */}
            <div>
              <label
                className="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
                style={{ color: 'var(--color-text-sub)' }}
              >
                Mobile Number
              </label>
              <div className="relative">
                <span
                  className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--color-text-sub)' }}
                >
                  smartphone
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="vp-input pl-9"
                  placeholder="Enter registered mobile"
                  autoComplete="tel"
                  data-testid="login-phone-input"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                className="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
                style={{ color: 'var(--color-text-sub)' }}
              >
                Password
              </label>
              <div className="relative">
                <span
                  className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--color-text-sub)' }}
                >
                  lock
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="vp-input pl-9 pr-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  data-testid="login-password-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--color-text-sub)' }}
                >
                  <span className="material-symbols-outlined sz-18">
                    {showPass ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="login-submit-btn"
              className="w-full py-3 rounded-xl font-semibold text-white transition-transform active:scale-95 flex items-center justify-center gap-2 mt-2"
              style={{
                background: loading ? 'var(--primary)' : 'var(--gradient-primary)',
                boxShadow: loading ? 'none' : 'var(--shadow-primary)',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? (
                <>
                  <div className="vp-spinner" style={{ borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }} />
                  Authenticating...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined sz-18">verified_user</span>
                  Secure Login
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs mt-4" style={{ color: 'var(--color-text-sub)' }}>
          System protected · Vidya Printers ERP
        </p>
      </div>
    </div>
  );
}
