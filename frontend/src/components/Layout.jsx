import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import FAB from './FAB';
import { useAuth } from '../contexts/AuthContext';
import { Toaster } from 'react-hot-toast';

export default function Layout() {
  const { isStaff } = useAuth();
  const { pathname } = useLocation();

  const isHubPage = (pathname.startsWith('/orders/') && pathname !== '/orders/new') ||
    (pathname.startsWith('/customers/') && pathname.split('/').length > 2);

  if (!isStaff) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--color-bg)' }}>
        <Toaster position="top-center" />
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-bg)' }}>
      <Toaster position="top-right" />
      <Sidebar />

      {/* Main content */}
      <main className="flex-1 min-h-screen overflow-x-hidden pb-20 lg:pb-0 lg:ml-64">
        <Outlet />
      </main>

      <BottomNav />
      {!isHubPage && <FAB />}
    </div>
  );
}
