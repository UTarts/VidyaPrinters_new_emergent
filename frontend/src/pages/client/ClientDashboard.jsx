import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../contexts/ThemeContext';
import { Toaster } from 'react-hot-toast';

const STATUS_STEPS = [
  { key: 'Pending', label: 'Order Confirmed', icon: 'check_circle', desc: 'Your order has been received' },
  { key: 'Printing', label: 'In Production', icon: 'print', desc: 'Being printed right now' },
  { key: 'Ready', label: 'Ready for Pickup', icon: 'inventory_2', desc: 'Come collect your order!' },
  { key: 'Collected', label: 'Collected', icon: 'done_all', desc: 'Order complete' },
];

export default function ClientDashboard() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [profile, setProfile] = useState(null);
  const [clientData, setClientData] = useState(null);
  const [activeOrders, setActiveOrders] = useState([]);
  const [pastOrders, setPastOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate('/login'); return; }

    const [profRes, ordersRes] = await Promise.all([
      supabase.from('profiles').select('*, clients_data(total_dues, business_name)').eq('id', user.id).single(),
      supabase.from('orders').select('*, order_items(custom_service_name)').eq('client_id', user.id).order('created_at', { ascending: false }),
    ]);

    setProfile(profRes.data);
    setClientData(profRes.data?.clients_data?.[0]);
    const all = ordersRes.data || [];
    setActiveOrders(all.filter(o => !['Collected', 'Delivered'].includes(o.status)));
    setPastOrders(all.filter(o => ['Collected', 'Delivered'].includes(o.status)));
    setLoading(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate('/login');
  }

  function getStepIndex(status) {
    return STATUS_STEPS.findIndex(s => s.key === status);
  }

  const dues = clientData?.total_dues || 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
        <Toaster position="top-center" />
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <span className="material-symbols-outlined text-white sz-28">print</span>
          </div>
          <div className="vp-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)' }} data-testid="client-dashboard">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="sticky top-0 z-20 px-5 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <span className="material-symbols-outlined text-white sz-20">print</span>
          </div>
          <div>
            <p className="text-sm font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Vidya Printers</p>
            <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
              Hi, {profile?.full_name?.split(' ')[0] || 'Customer'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--color-text-sub)' }}>
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <button onClick={signOut} className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: '#ef4444' }}>logout</span>
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 py-5 space-y-5">
        {/* Dues Banner */}
        {dues > 0 ? (
          <div className="rounded-2xl p-4 animate-slide-up"
            style={{ background: 'rgba(239,68,68,0.08)', border: '2px solid rgba(239,68,68,0.3)' }}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(239,68,68,0.15)' }}>
                <span className="material-symbols-outlined sz-20" style={{ color: '#ef4444' }}>account_balance_wallet</span>
              </div>
              <div className="flex-1">
                <p className="font-bold" style={{ color: '#ef4444', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Payment Pending</p>
                <p className="text-2xl font-bold mt-0.5" style={{ color: '#ef4444' }}>₹{dues.toLocaleString('en-IN')}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-sub)' }}>Please clear your dues to avoid delays</p>
              </div>
              <button onClick={() => setShowQR(true)} data-testid="pay-now-btn"
                className="flex-shrink-0 px-3 py-1.5 rounded-xl text-sm font-bold text-white"
                style={{ background: '#ef4444' }}>
                Pay Now
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl p-4 flex items-center gap-3 animate-slide-up"
            style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}>
            <span className="material-symbols-outlined sz-24" style={{ color: '#22c55e' }}>verified</span>
            <div>
              <p className="font-semibold text-sm" style={{ color: '#22c55e' }}>All dues cleared</p>
              <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Thank you for timely payments!</p>
            </div>
          </div>
        )}

        {/* Active Orders / Live Tracking */}
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
          <div className="px-5 py-4" style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Live Order Tracking</h2>
              <span className="status-pill text-xs" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Live
              </span>
            </div>
          </div>
          <div style={{ background: 'var(--color-surface)', padding: '20px' }}>
            {activeOrders.length === 0 ? (
              <div className="flex flex-col items-center py-8 gap-2">
                <span className="material-symbols-outlined sz-32" style={{ color: 'var(--color-border)' }}>check_circle</span>
                <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No active orders right now</p>
              </div>
            ) : activeOrders.map(order => {
              const stepIdx = getStepIndex(order.status);
              return (
                <div key={order.id} className="mb-6 last:mb-0">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="font-bold" style={{ color: 'var(--color-text)' }}>
                        {order.order_items?.[0]?.custom_service_name || 'Print Job'}
                      </p>
                      <p className="text-xs font-mono" style={{ color: '#1173d4' }}>
                        {order.display_id || `#${order.id.split('-')[0].toUpperCase()}`}
                      </p>
                    </div>
                    <span className="status-pill text-xs"
                      style={{ background: 'rgba(17,115,212,0.1)', color: '#1173d4' }}>
                      {order.status}
                    </span>
                  </div>
                  {/* Progress Steps */}
                  <div className="relative pl-7">
                    {STATUS_STEPS.map((step, i) => {
                      const done = i < stepIdx;
                      const active = i === stepIdx;
                      const future = i > stepIdx;
                      return (
                        <div key={step.key} className="flex items-start gap-3 relative mb-5 last:mb-0">
                          {/* Line */}
                          {i < STATUS_STEPS.length - 1 && (
                            <div className="absolute left-[-20px] top-6 w-0.5 bottom-[-20px]"
                              style={{ background: done ? '#22c55e' : 'var(--color-border)' }} />
                          )}
                          {/* Circle */}
                          <div
                            className="absolute left-[-25px] top-0.5 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{
                              background: done ? '#22c55e' : active ? '#1173d4' : 'var(--color-bg)',
                              border: `2px solid ${done ? '#22c55e' : active ? '#1173d4' : 'var(--color-border)'}`,
                            }}>
                            {(done || active) ? (
                              <span className="material-symbols-outlined sz-12 text-white">
                                {done ? 'check' : step.icon}
                              </span>
                            ) : null}
                          </div>
                          <div>
                            <p className="text-sm font-semibold" style={{ color: future ? 'var(--color-text-sub)' : 'var(--color-text)' }}>
                              {step.label}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{step.desc}</p>
                            {active && (
                              <span className="status-pill mt-1 text-xs animate-pulse"
                                style={{ background: 'rgba(17,115,212,0.1)', color: '#1173d4' }}>
                                Current status
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Past Orders */}
        {pastOrders.length > 0 && (
          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
            <div className="px-5 py-4" style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
              <h2 className="font-bold text-sm" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Past Orders</h2>
            </div>
            {pastOrders.map(order => (
              <div key={order.id} className="flex items-center gap-3 px-5 py-3"
                style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(34,197,94,0.1)' }}>
                  <span className="material-symbols-outlined sz-18" style={{ color: '#22c55e' }}>done_all</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                    {order.order_items?.[0]?.custom_service_name || 'Print Job'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
                    {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>₹{(order.total_amount || 0).toLocaleString('en-IN')}</p>
                  <span className="status-pill text-xs" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>Collected</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Contact */}
        <a href="https://wa.me/919999999999" target="_blank" rel="noopener noreferrer"
          data-testid="whatsapp-contact-btn"
          className="flex items-center justify-center gap-3 py-4 rounded-2xl font-semibold text-white transition-transform active:scale-95"
          style={{ background: '#25d366', boxShadow: '0 4px 16px rgba(37,211,102,0.35)' }}>
          <span className="text-lg font-bold">WA</span>
          Chat with Us / New Request
        </a>
      </div>

      {/* QR Payment Modal */}
      {showQR && (
        <div className="modal-overlay" onClick={() => setShowQR(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Pay via UPI</h3>
              <button onClick={() => setShowQR(false)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <p className="text-sm mb-4" style={{ color: 'var(--color-text-sub)' }}>
              Scan the QR code below to pay ₹{dues.toLocaleString('en-IN')}
            </p>
            {/* QR Code placeholder - replace with actual QR */}
            <div className="w-full aspect-square rounded-2xl flex items-center justify-center mx-auto max-w-[280px]"
              style={{ background: 'var(--color-bg)', border: '2px dashed var(--color-border)' }}>
              <div className="text-center">
                <span className="material-symbols-outlined sz-40" style={{ color: 'var(--color-text-sub)' }}>qr_code_2</span>
                <p className="text-sm font-semibold mt-2" style={{ color: 'var(--color-text)' }}>Vidya Printers</p>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-sub)' }}>UPI: vidyaprinters@upi</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-sub)' }}>Amount: ₹{dues.toLocaleString('en-IN')}</p>
              </div>
            </div>
            <p className="text-center text-xs mt-4" style={{ color: 'var(--color-text-sub)' }}>
              After payment, please share screenshot on WhatsApp for confirmation.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
