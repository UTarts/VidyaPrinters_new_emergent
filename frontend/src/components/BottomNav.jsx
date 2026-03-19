import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const ITEMS = [
  { name: 'Home', href: '/dashboard', d: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { name: 'Orders', href: '/orders', d: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { name: 'Clients', href: '/customers', d: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
  { name: 'Stock', href: '/inventory', d: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
  { name: 'More', href: '/services', d: 'M4 6h16M4 10h16M4 14h16M4 18h16' },
];

export default function BottomNav() {
  const { pathname } = useLocation();
  const isHub = (pathname.startsWith('/orders/') && pathname !== '/orders/new') ||
    (pathname.startsWith('/customers/') && pathname.split('/').length > 2) ||
    (pathname.startsWith('/employees/') && pathname.split('/').length > 2);

  if (isHub) return null;

  return (
    <nav
      data-testid="bottom-nav"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 flex items-stretch bottom-safe"
      style={{
        background: 'rgba(var(--surface-rgb, 255,255,255), 0.85)',
        backdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--border)',
      }}
    >
      {ITEMS.map(item => {
        const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            to={item.href}
            data-testid={`bottom-nav-${item.name.toLowerCase()}`}
            className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-all"
            style={{ color: active ? 'var(--primary)' : 'var(--text-3)' }}
          >
            <svg
              width="22" height="22"
              viewBox="0 0 24 24"
              fill={active ? 'rgba(109,40,217,0.15)' : 'none'}
              stroke="currentColor"
              strokeWidth={active ? '2' : '1.5'}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all"
            >
              <path d={item.d} />
            </svg>
            <span className="text-[10px] font-semibold tracking-wide">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
