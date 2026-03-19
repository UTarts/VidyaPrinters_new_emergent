import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ACTIONS = [
  { label: 'New Order', href: '/orders/new', gradient: 'linear-gradient(135deg,#7C3AED,#4F46E5)', icon: 'M12 4v16m8-8H4' },
  { label: 'New Client', href: '/customers?new=1', gradient: 'linear-gradient(135deg,#059669,#10B981)', icon: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z' },
  { label: 'Log Expense', href: '/financials?expense=1', gradient: 'linear-gradient(135deg,#D97706,#F59E0B)', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
];

export default function FAB() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />}

      <div className="fixed bottom-24 lg:bottom-8 right-5 lg:right-8 z-50 flex flex-col items-end gap-3">
        {open && ACTIONS.map((a, i) => (
          <button
            key={a.label}
            onClick={() => { setOpen(false); navigate(a.href); }}
            data-testid={`fab-${a.label.toLowerCase().replace(/\s+/g, '-')}`}
            className="flex items-center gap-3 animate-slide-up"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span
              className="text-xs font-bold px-3 py-2 rounded-xl shadow-lg"
              style={{ background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}
            >
              {a.label}
            </span>
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-xl"
              style={{ background: a.gradient, boxShadow: '0 8px 20px rgba(0,0,0,0.2)' }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d={a.icon} />
              </svg>
            </div>
          </button>
        ))}

        <button
          data-testid="fab-main"
          onClick={() => setOpen(!open)}
          className="w-14 h-14 rounded-2xl shadow-2xl flex items-center justify-center transition-all active:scale-95 hover:scale-105"
          style={{
            background: 'var(--gradient-primary)',
            boxShadow: '0 8px 30px rgba(109,40,217,0.5)',
            transform: open ? 'rotate(45deg)' : 'rotate(0)',
            transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s',
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
    </>
  );
}
