import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

export default function CustomersList() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone_number: '', business_name: '', gst_number: '' });
  const [saving, setSaving] = useState(false);
  const [orderCounts, setOrderCounts] = useState({});

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    setLoading(true);
    const [custRes, ordersRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, phone_number, clients_data(total_dues, business_name)').eq('role', 'client').order('full_name'),
      supabase.from('orders').select('client_id').not('status', 'in', '("Collected","Delivered")'),
    ]);
    setCustomers(custRes.data || []);
    const counts = {};
    (ordersRes.data || []).forEach(o => { counts[o.client_id] = (counts[o.client_id] || 0) + 1; });
    setOrderCounts(counts);
    setLoading(false);
  }

  async function handleCreateClient() {
    if (!form.phone_number || !form.full_name) { toast.error('Name and phone are required'); return; }
    setSaving(true);
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/create-client`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name,
          phone_number: form.phone_number,
          email: `${form.phone_number.trim()}@vidyaprinters.com`,
          password: `VP${form.phone_number.slice(-4)}@2024`,
          business_name: form.business_name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Client created! Login: phone / VP[last4]@2024');
        setShowNewModal(false);
        setForm({ full_name: '', phone_number: '', business_name: '', gst_number: '' });
        await fetchAll();
      } else {
        toast.error(data.error || 'Failed to create client');
      }
    } catch {
      toast.error('Server error');
    }
    setSaving(false);
  }

  const filtered = customers.filter(c =>
    c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone_number?.includes(search) ||
    c.clients_data?.[0]?.business_name?.toLowerCase().includes(search.toLowerCase())
  );

  const COLORS = ['var(--primary)', '#22c55e', '#8b5cf6', '#f97316', '#ef4444', '#06b6d4'];

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="customers-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>CRM Hub</p>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Customers</h1>
        </div>
        <button onClick={() => setShowNewModal(true)} data-testid="add-customer-btn"
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm transition-transform active:scale-95"
          style={{ background: 'var(--gradient-primary)', boxShadow: 'var(--shadow-primary)' }}>
          <span className="material-symbols-outlined sz-18">person_add</span>
          New Client
        </button>
      </div>

      <div className="px-5 lg:px-8 py-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-sub)' }}>search</span>
          <input className="vp-input pl-9" placeholder="Search by name, phone or business..." value={search}
            onChange={e => setSearch(e.target.value)} data-testid="customers-search" />
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total Clients', value: customers.length, icon: 'group', color: 'var(--primary)' },
            { label: 'Active Jobs', value: Object.values(orderCounts).reduce((a, b) => a + b, 0), icon: 'pending_actions', color: '#eab308' },
            { label: 'With Dues', value: customers.filter(c => (c.clients_data?.[0]?.total_dues || 0) > 0).length, icon: 'account_balance_wallet', color: '#ef4444' },
          ].map(s => (
            <div key={s.label} className="rounded-xl p-3 text-center" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
              <span className="material-symbols-outlined sz-18" style={{ color: s.color }}>{s.icon}</span>
              <p className="text-lg font-bold mt-1" style={{ color: 'var(--color-text)' }}>{s.value}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-16"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <span className="material-symbols-outlined sz-40" style={{ color: 'var(--color-border)' }}>group</span>
            <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No clients found</p>
          </div>
        ) : (
          <div className="space-y-2 stagger-children">
            {filtered.map((c, idx) => {
              const dues = c.clients_data?.[0]?.total_dues || 0;
              const activeOrders = orderCounts[c.id] || 0;
              const color = COLORS[idx % COLORS.length];
              const initials = c.full_name?.substring(0, 2).toUpperCase() || 'CL';
              return (
                <Link key={c.id} to={`/customers/${c.id}`} data-testid={`customer-item-${c.id}`}
                  className="flex items-center gap-4 p-4 rounded-2xl transition-all hover:shadow-md animate-slide-up"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', textDecoration: 'none' }}>
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-white text-sm"
                    style={{ background: color }}>
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate" style={{ color: 'var(--color-text)' }}>{c.full_name}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--color-text-sub)' }}>
                      {c.clients_data?.[0]?.business_name || c.phone_number}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {activeOrders > 0 && (
                        <span className="status-pill" style={{ background: 'rgba(109,40,217,0.1)', color: 'var(--primary)' }}>
                          <span className="material-symbols-outlined sz-12">pending_actions</span>
                          {activeOrders} active
                        </span>
                      )}
                      {dues > 0 ? (
                        <span className="status-pill animate-pulse-red" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                          <span className="material-symbols-outlined sz-12">account_balance_wallet</span>
                          ₹{dues.toLocaleString('en-IN')} due
                        </span>
                      ) : (
                        <span className="status-pill" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
                          <span className="material-symbols-outlined sz-12">check_circle</span>
                          Cleared
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="material-symbols-outlined sz-18 flex-shrink-0" style={{ color: 'var(--color-text-sub)' }}>chevron_right</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* New Client Modal */}
      {showNewModal && (
        <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Add New Client</h3>
              <button onClick={() => setShowNewModal(false)} style={{ color: 'var(--color-text-sub)' }}>
                <span className="material-symbols-outlined sz-20">close</span>
              </button>
            </div>
            <div className="space-y-3">
              <input className="vp-input" placeholder="Full Name *" value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} data-testid="new-client-name" />
              <input className="vp-input" placeholder="Mobile Number * (used for login)" type="tel"
                value={form.phone_number} onChange={e => setForm(f => ({ ...f, phone_number: e.target.value }))} data-testid="new-client-phone" />
              <input className="vp-input" placeholder="Business Name (optional)"
                value={form.business_name} onChange={e => setForm(f => ({ ...f, business_name: e.target.value }))} />
              <div className="p-3 rounded-xl text-xs" style={{ background: 'rgba(109,40,217,0.06)', color: 'var(--color-text-sub)', border: '1px solid rgba(109,40,217,0.15)' }}>
                Default password: VP[last 4 digits of phone]@2024
              </div>
              <button onClick={handleCreateClient} disabled={saving} data-testid="save-new-client-btn"
                className="w-full py-3 rounded-xl font-semibold text-white"
                style={{ background: saving ? 'rgba(109,40,217,0.7)' : 'var(--primary)' }}>
                {saving ? 'Creating...' : 'Create Client'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
