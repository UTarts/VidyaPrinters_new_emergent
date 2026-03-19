import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function LoadingScreen() {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'var(--color-bg)' }}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30 animate-pulse">
          <span className="material-symbols-outlined text-white sz-28">print</span>
        </div>
        <div className="vp-spinner" />
        <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>Loading...</p>
      </div>
    </div>
  );
}

export function StaffRoute({ children }) {
  const { user, profile, loading, isStaff } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (profile && !isStaff) return <Navigate to="/client/dashboard" replace />;
  return children;
}

export function AdminRoute({ children }) {
  const { user, profile, loading, isAdmin } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (profile && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

export function ClientRoute({ children }) {
  const { user, profile, loading, isClient } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (profile && !isClient) return <Navigate to="/dashboard" replace />;
  return children;
}

export function PublicRoute({ children }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user && profile) {
    if (profile.role === 'client') return <Navigate to="/client/dashboard" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}
