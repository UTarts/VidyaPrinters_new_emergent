import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const EXPENSE_CATS = ['Supplier Payout', 'Utility / Bill', 'Machine Maintenance', 'Staff Salary', 'Other Expense'];
const CAT_ICONS = { 'Supplier Payout': 'local_shipping', 'Utility / Bill': 'bolt', 'Machine Maintenance': 'build', 'Staff Salary': 'payments', 'Other Expense': 'receipt' };
const CAT_COLORS = { 'Supplier Payout': '#f97316', 'Utility / Bill': 'var(--primary)', 'Machine Maintenance': '#8b5cf6', 'Staff Salary': '#22c55e', 'Other Expense': '#6b7280' };

export default function Financials() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [revealMoney, setRevealMoney] = useState(false);
  const [metrics, setMetrics] = useState({ revenue: 0, dues: 0, expenses: 0, gst: 0, profit: 0 });
  const [expenses, setExpenses] = useState([]);
  const [showExpModal, setShowExpModal] = useState(false);
  const [expForm, setExpForm] = useState({ category: 'Supplier Payout', amount: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [dateRange, setDateRange] = useState('all');

  useEffect(() => { fetchData(); }, [dateRange]);

  async function fetchData() {
    setLoading(true);
    let ordersQuery = supabase.from('orders').select('total_amount, amount_paid, gst_amount, status');
    let expQuery = supabase.from('expenses').select('*').order('created_at', { ascending: false });

    if (dateRange === '30d') {
      const since = new Date(); since.setDate(since.getDate() - 30);
      ordersQuery = ordersQuery.gte('created_at', since.toISOString());
      expQuery = expQuery.gte('created_at', since.toISOString());
    } else if (dateRange === '7d') {
      const since = new Date(); since.setDate(since.getDate() - 7);
      ordersQuery = ordersQuery.gte('created_at', since.toISOString());
      expQuery = expQuery.gte('created_at', since.toISOString());
    }

    const [ordersRes, expRes, clientsRes] = await Promise.all([
      ordersQuery,
      expQuery,
      supabase.from('clients_data').select('total_dues'),
    ]);

    const orders = ordersRes.data || [];
    const revenue = orders.reduce((s, o) => s + (o.amount_paid || 0), 0);
    const totalGst = orders.reduce((s, o) => s + (o.gst_amount || 0), 0);
    const totalDues = (clientsRes.data || []).reduce((s, c) => s + (c.total_dues || 0), 0);
    const expList = expRes.data || [];
    const totalExp = expList.reduce((s, e) => s + (e.amount || 0), 0);

    setMetrics({ revenue, dues: totalDues, expenses: totalExp, gst: totalGst, profit: revenue - totalExp });
    setExpenses(expList);
    setLoading(false);
  }

  const fmt = v => revealMoney ? `₹${v.toLocaleString('en-IN')}` : '••••••';

  async function logExpense() {
    if (!expForm.amount || !expForm.category) { toast.error('Fill all fields'); return; }
    setSaving(true);
    const { error } = await supabase.from('expenses').insert({
      category: expForm.category,
      amount: parseFloat(expForm.amount),
      description: expForm.description,
      logged_by: profile?.full_name || 'Admin',
    });
    if (error) toast.error(error.message);
    else { toast.success('Expense logged!'); setShowExpModal(false); setExpForm({ category: 'Supplier Payout', amount: '', description: '' }); await fetchData(); }
    setSaving(false);
  }

  async function exportGST() {
    const { data: orders } = await supabase.from('orders')
      .select('display_id, created_at, profiles(full_name), total_amount, gst_amount, amount_paid')
      .order('created_at');

    if (!orders?.length) { toast.error('No orders to export'); return; }

    const rows = [
      ['Order ID', 'Date', 'Client', 'Total Amount', 'GST Amount', 'Amount Paid', 'Balance'],
      ...orders.map(o => [
        o.display_id || o.id,
        format(new Date(o.created_at), 'dd/MM/yyyy'),
        o.profiles?.full_name || '',
        o.total_amount || 0,
        o.gst_amount || 0,
        o.amount_paid || 0,
        (o.total_amount || 0) - (o.amount_paid || 0),
      ]),
    ];

    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vidya-gst-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    toast.success('GST report downloaded!');
  }

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="financials-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Master Ledger</p>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Financials</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setRevealMoney(!revealMoney)} data-testid="financials-privacy-toggle"
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--color-text-sub)' }}>
              {revealMoney ? 'visibility' : 'visibility_off'}
            </span>
          </button>
          <button onClick={exportGST} data-testid="export-gst-btn"
            className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-sm"
            style={{ background: 'rgba(109,40,217,0.1)', color: 'var(--primary)', border: '1px solid rgba(109,40,217,0.2)' }}>
            <span className="material-symbols-outlined sz-16">download</span>
            GST Export
          </button>
        </div>
      </div>

      <div className="px-5 lg:px-8 py-5 space-y-5">
        {/* Date Range Filter */}
        <div className="flex gap-2">
          {[{ key: 'all', label: 'All Time' }, { key: '30d', label: 'Last 30 Days' }, { key: '7d', label: 'Last 7 Days' }].map(r => (
            <button key={r.key} onClick={() => setDateRange(r.key)}
              className="px-3 py-1.5 rounded-full text-xs font-bold transition-colors"
              style={dateRange === r.key
                ? { background: 'var(--primary)', color: 'white' }
                : { background: 'var(--color-surface)', color: 'var(--color-text-sub)', border: '1px solid var(--color-border)' }}>
              {r.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>
        ) : (
          <>
            {/* Big Revenue Card */}
            <div className="rounded-2xl p-6 relative overflow-hidden"
              style={{ background: 'var(--primary)', boxShadow: '0 8px 24px rgba(109,40,217,0.35)' }}>
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-10"
                style={{ background: 'white', transform: 'translate(20%, -30%)' }} />
              <p className="text-white/70 text-sm font-medium mb-1">Total Revenue Collected</p>
              <p className={`text-4xl font-bold text-white ${!revealMoney ? 'privacy-blur' : ''}`}
                style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
                {fmt(metrics.revenue)}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <span className="material-symbols-outlined sz-16 text-white/70">trending_up</span>
                <p className="text-white/70 text-xs">
                  Estimated Profit: <span className="font-bold text-white">{fmt(metrics.profit)}</span>
                </p>
              </div>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: 'Market Dues', value: metrics.dues, icon: 'account_balance_wallet', color: '#ef4444', sublabel: 'Pending payments' },
                { label: 'Total Expenses', value: metrics.expenses, icon: 'receipt_long', color: '#f97316', sublabel: 'All payouts & bills' },
                { label: 'GST Liability', value: metrics.gst, icon: 'percent', color: '#8b5cf6', sublabel: 'Tax on collected orders' },
              ].map(m => (
                <div key={m.label} className="rounded-2xl p-4"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${m.color}15` }}>
                      <span className="material-symbols-outlined sz-16" style={{ color: m.color }}>{m.icon}</span>
                    </div>
                  </div>
                  <p className={`text-xl font-bold ${!revealMoney ? 'privacy-blur' : ''}`}
                    style={{ color: m.color, fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
                    {fmt(m.value)}
                  </p>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--color-text)' }}>{m.label}</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{m.sublabel}</p>
                </div>
              ))}
            </div>

            {/* Expense Log */}
            <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
              <div className="flex items-center justify-between px-5 py-4"
                style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
                <h2 className="font-bold text-sm" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Expense Log</h2>
                <button onClick={() => setShowExpModal(true)} data-testid="add-expense-btn"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold"
                  style={{ background: 'rgba(109,40,217,0.1)', color: 'var(--primary)' }}>
                  <span className="material-symbols-outlined sz-14">add</span>
                  Log Expense
                </button>
              </div>
              {expenses.length === 0 ? (
                <div className="flex flex-col items-center py-10 gap-2" style={{ background: 'var(--color-surface)' }}>
                  <span className="material-symbols-outlined sz-32" style={{ color: 'var(--color-border)' }}>receipt_long</span>
                  <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No expenses logged yet</p>
                </div>
              ) : expenses.map(exp => {
                const color = CAT_COLORS[exp.category] || '#6b7280';
                const icon = CAT_ICONS[exp.category] || 'receipt';
                return (
                  <div key={exp.id} className="flex items-center gap-3 px-5 py-3"
                    style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
                      <span className="material-symbols-outlined sz-18" style={{ color }}>{icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>{exp.description || exp.category}</p>
                      <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
                        {exp.category} · {format(new Date(exp.created_at), 'MMM d, yyyy')} · By {exp.logged_by}
                      </p>
                    </div>
                    <p className={`text-sm font-bold flex-shrink-0 ${!revealMoney ? 'privacy-blur' : ''}`}
                      style={{ color: '#ef4444' }}>
                      -{fmt(exp.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Expense Modal */}
      {showExpModal && (
        <div className="modal-overlay" onClick={() => setShowExpModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Log Expense</h3>
              <button onClick={() => setShowExpModal(false)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <div className="space-y-3">
              <select className="vp-input" value={expForm.category}
                onChange={e => setExpForm(f => ({ ...f, category: e.target.value }))} data-testid="expense-category">
                {EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}
              </select>
              <input type="number" min="0" className="vp-input" placeholder="Amount (₹)"
                value={expForm.amount} onChange={e => setExpForm(f => ({ ...f, amount: e.target.value }))} data-testid="expense-amount" />
              <textarea className="vp-input resize-none" rows={3} placeholder="Description / Vendor name..."
                value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} />
              <button onClick={logExpense} disabled={saving} data-testid="save-expense-btn"
                className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: saving ? 'rgba(109,40,217,0.7)' : 'var(--primary)' }}>
                {saving ? 'Saving...' : 'Log Expense'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
