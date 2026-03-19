import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

function StatCard({ icon, label, value, sublabel, color = 'var(--primary)', reveal, isFinancial, onClick }) {
  const displayVal = isFinancial && !reveal ? '••••••' : value;
  return (
    <div
      className="rounded-2xl p-5 transition-all cursor-pointer hover:scale-[1.02] group"
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
      onClick={onClick}
      data-testid={`stat-${label.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: `${color}18` }}
        >
          <span className="material-symbols-outlined sz-20" style={{ color }}>{icon}</span>
        </div>
        {isFinancial && (
          <span className="material-symbols-outlined sz-16" style={{ color: 'var(--color-text-sub)' }}>
            {reveal ? 'visibility' : 'visibility_off'}
          </span>
        )}
      </div>
      <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--color-text-sub)' }}>
        {label}
      </p>
      <p
        className={`text-2xl font-bold transition-all ${isFinancial && !reveal ? 'privacy-blur' : ''}`}
        style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
      >
        {displayVal}
      </p>
      {sublabel && (
        <p className="text-xs mt-1" style={{ color: 'var(--color-text-sub)' }}>{sublabel}</p>
      )}
    </div>
  );
}

function MachineCard({ name, icon, status, color, desc }) {
  const statusColors = {
    Running: { bg: '#22c55e18', text: '#22c55e', dot: '#22c55e' },
    Idle: { bg: '#eab30818', text: '#eab308', dot: '#eab308' },
    Maintenance: { bg: '#ef444418', text: '#ef4444', dot: '#ef4444' },
  };
  const sc = statusColors[status] || statusColors.Idle;
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl transition-colors"
      style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}
    >
      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: sc.bg }}>
        <span className="material-symbols-outlined sz-18" style={{ color: sc.dot }}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>{name}</p>
        <p className="text-xs truncate" style={{ color: 'var(--color-text-sub)' }}>{desc}</p>
      </div>
      <span
        className="text-xs font-bold px-2 py-0.5 rounded-full"
        style={{ background: sc.bg, color: sc.text }}
      >
        {status}
      </span>
    </div>
  );
}

const MACHINES = [
  { name: 'Heidelberg SM 74', icon: 'print', status: 'Running', desc: '4-color offset press' },
  { name: 'Flex Banner Machine', icon: 'imagesmode', status: 'Idle', desc: 'Solvent printing' },
  { name: 'Polar Cutter 115', icon: 'content_cut', status: 'Running', desc: 'High-speed cutter' },
  { name: 'Lamination Unit', icon: 'layers', status: 'Maintenance', desc: 'Hot & cold lamination' },
];

export default function Dashboard() {
  const { profile, isAdmin } = useAuth();
  const [revealMoney, setRevealMoney] = useState(false);
  const [stats, setStats] = useState({ totalOrders: 0, pendingJobs: 0, lowStock: 0, todayRevenue: 0, totalDues: 0 });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const [ordersRes, inventoryRes, activityRes] = await Promise.all([
        supabase.from('orders').select('id, status, created_at, amount_paid, total_amount', { count: 'exact' }),
        supabase.from('inventory').select('id, item_name, current_stock_quantity, low_stock_warning_level'),
        supabase.from('timeline_events').select('*, profiles(full_name)').order('created_at', { ascending: false }).limit(8),
      ]);

      const orders = ordersRes.data || [];
      const pendingJobs = orders.filter(o => ['Pending', 'Printing', 'Awaiting Approval'].includes(o.status)).length;
      const lowStock = (inventoryRes.data || []).filter(i => i.current_stock_quantity <= i.low_stock_warning_level).length;

      // Today revenue
      const today = new Date(); today.setHours(0,0,0,0);
      const todayOrders = orders.filter(o => new Date(o.created_at) >= today);
      const todayRevenue = todayOrders.reduce((sum, o) => sum + (o.amount_paid || 0), 0);

      // Total dues
      const { data: clients } = await supabase.from('clients_data').select('total_dues');
      const totalDues = (clients || []).reduce((sum, c) => sum + (c.total_dues || 0), 0);

      setStats({
        totalOrders: orders.length,
        pendingJobs,
        lowStock,
        todayRevenue,
        totalDues,
      });
      setRecentActivity(activityRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const activityIconMap = {
    Note: { icon: 'chat', color: 'var(--primary)' },
    Payment: { icon: 'payments', color: '#22c55e' },
    Status_Change: { icon: 'autorenew', color: '#eab308' },
    Attachment: { icon: 'attach_file', color: '#8b5cf6' },
    Material_Log: { icon: 'inventory_2', color: '#f97316' },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="vp-spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen animate-fade-in"
      style={{ background: 'var(--color-bg)' }}
      data-testid="dashboard-page"
    >
      {/* Top Header */}
      <div
        className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{
          background: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
            {greeting()}, {profile?.full_name?.split(' ')[0] || 'Admin'}
          </p>
          <h1
            className="text-xl font-bold"
            style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            Master Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setRevealMoney(!revealMoney)}
            data-testid="privacy-toggle"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}
            title={revealMoney ? 'Hide financials' : 'Show financials'}
          >
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--color-text-sub)' }}>
              {revealMoney ? 'visibility' : 'visibility_off'}
            </span>
          </button>
          <button
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}
          >
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--color-text-sub)' }}>notifications</span>
          </button>
        </div>
      </div>

      <div className="px-5 lg:px-8 py-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 stagger-children animate-slide-up">
          <StatCard
            icon="receipt_long"
            label="Total Orders"
            value={stats.totalOrders}
            sublabel="All time"
            color="var(--primary)"
          />
          <StatCard
            icon="pending_actions"
            label="Active Jobs"
            value={stats.pendingJobs}
            sublabel="In production"
            color="#eab308"
          />
          <StatCard
            icon="inventory_2"
            label="Low Stock"
            value={stats.lowStock}
            sublabel="Items need restock"
            color="#ef4444"
          />
          {isAdmin && (
            <StatCard
              icon="payments"
              label="Today Revenue"
              value={`₹${stats.todayRevenue.toLocaleString('en-IN')}`}
              sublabel="Payments received"
              color="#22c55e"
              isFinancial
              reveal={revealMoney}
              onClick={() => setRevealMoney(!revealMoney)}
            />
          )}
        </div>

        {/* Dues Alert (Admin only) */}
        {isAdmin && stats.totalDues > 0 && (
          <Link
            to="/financials"
            data-testid="dues-alert"
            className="flex items-center gap-4 p-4 rounded-2xl animate-slide-up"
            style={{
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(239, 68, 68, 0.15)' }}
            >
              <span className="material-symbols-outlined sz-20" style={{ color: '#ef4444' }}>account_balance_wallet</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold" style={{ color: '#ef4444' }}>Pending Market Dues</p>
              <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
                {revealMoney
                  ? `₹${stats.totalDues.toLocaleString('en-IN')} outstanding`
                  : '•••••• outstanding'}
              </p>
            </div>
            <span className="material-symbols-outlined sz-18" style={{ color: '#ef4444' }}>arrow_forward</span>
          </Link>
        )}

        {/* Two column layout for larger screens */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Machine Status */}
          <div
            className="lg:col-span-1 rounded-2xl p-5"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2
                className="text-sm font-bold"
                style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
              >
                Factory Floor
              </h2>
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e' }}
              >
                Live
              </span>
            </div>
            <div className="space-y-2">
              {MACHINES.map(m => <MachineCard key={m.name} {...m} />)}
            </div>
          </div>

          {/* Activity Feed */}
          <div
            className="lg:col-span-2 rounded-2xl p-5"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2
                className="text-sm font-bold"
                style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
              >
                Recent Activity
              </h2>
              <Link
                to="/orders"
                className="text-xs font-semibold"
                style={{ color: 'var(--primary)' }}
              >
                View all
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <span className="material-symbols-outlined sz-32" style={{ color: 'var(--color-border)' }}>timeline</span>
                <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No activity yet</p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-72">
                {recentActivity.map(event => {
                  const { icon, color } = activityIconMap[event.event_type] || { icon: 'info', color: 'var(--primary)' };
                  return (
                    <div key={event.id} className="flex items-start gap-3">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ background: `${color}18` }}
                      >
                        <span className="material-symbols-outlined sz-16" style={{ color }}>{icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm" style={{ color: 'var(--color-text)' }}>{event.description}</p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-sub)' }}>
                          {event.author_name} · {format(new Date(event.created_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div
          className="rounded-2xl p-5"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <h2
            className="text-sm font-bold mb-4"
            style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'New Order', icon: 'add_shopping_cart', href: '/orders/new', color: 'var(--primary)' },
              { label: 'View Orders', icon: 'receipt_long', href: '/orders', color: '#8b5cf6' },
              { label: 'Add Client', icon: 'person_add', href: '/customers', color: '#22c55e' },
              { label: 'Check Stock', icon: 'inventory_2', href: '/inventory', color: '#f97316' },
            ].map(action => (
              <Link
                key={action.label}
                to={action.href}
                data-testid={`quick-action-${action.label.toLowerCase().replace(/\s+/g, '-')}`}
                className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all hover:scale-105 active:scale-95"
                style={{ background: `${action.color}10`, border: `1px solid ${action.color}25` }}
              >
                <span className="material-symbols-outlined sz-24" style={{ color: action.color }}>{action.icon}</span>
                <span className="text-xs font-semibold text-center" style={{ color: action.color }}>{action.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
