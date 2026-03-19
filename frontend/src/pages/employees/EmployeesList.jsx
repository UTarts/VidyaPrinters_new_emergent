import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

export default function EmployeesList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [showNewModal, setShowNewModal] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone_number: '', designation: '', emp_id: '', role: 'employee' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, phone_number, role, created_at, permissions')
      .in('role', ['employee', 'admin'])
      .order('full_name');
    setEmployees(data || []);
    setLoading(false);
  }

  async function handleCreate() {
    if (!form.phone_number || !form.full_name) { toast.error('Name and phone required'); return; }
    setSaving(true);
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/create-employee`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          email: `${form.phone_number.trim()}@vidyaprinters.com`,
          password: `VP${form.phone_number.slice(-4)}@2024`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Employee created! Default pass: VP${form.phone_number.slice(-4)}@2024`);
        setShowNewModal(false);
        setForm({ full_name: '', phone_number: '', designation: '', emp_id: '', role: 'employee' });
        await fetchAll();
      } else toast.error(data.error || 'Failed');
    } catch { toast.error('Server error'); }
    setSaving(false);
  }

  const filtered = employees.filter(e => {
    const q = search.toLowerCase();
    const matchSearch = e.full_name?.toLowerCase().includes(q) || e.emp_id?.toLowerCase().includes(q) || e.designation?.toLowerCase().includes(q);
    return matchSearch && (filter === 'All' || e.status === filter);
  });

  const GRAD = ['from-blue-400 to-indigo-600', 'from-emerald-400 to-teal-600', 'from-orange-400 to-red-500', 'from-purple-400 to-pink-600'];

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="employees-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>HR Directory</p>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Employees</h1>
        </div>
        <button onClick={() => setShowNewModal(true)} data-testid="add-employee-btn"
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm active:scale-95"
          style={{ background: 'var(--gradient-primary)', boxShadow: 'var(--shadow-primary)' }}>
          <span className="material-symbols-outlined sz-18">person_add</span>
          Add Staff
        </button>
      </div>

      <div className="px-5 lg:px-8 py-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-sub)' }}>search</span>
          <input className="vp-input pl-9" placeholder="Search by name, ID or designation..." value={search}
            onChange={e => setSearch(e.target.value)} data-testid="employees-search" />
        </div>

        {/* Filter */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {['All', 'Active', 'On Leave', 'Inactive'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all"
              style={filter === f
                ? { background: 'var(--primary)', color: 'white' }
                : { background: 'var(--color-surface)', color: 'var(--color-text-sub)', border: '1px solid var(--color-border)' }}>
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <span className="material-symbols-outlined sz-40" style={{ color: 'var(--color-border)' }}>badge</span>
            <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No employees found</p>
          </div>
        ) : (
          <div className="space-y-2 stagger-children">
            {filtered.map((emp, idx) => {
              const initials = emp.full_name?.substring(0, 2).toUpperCase() || 'VP';
              const statusColor = emp.status === 'Active' ? '#22c55e' : emp.status === 'On Leave' ? '#eab308' : '#6b7280';
              return (
                <div key={emp.id} data-testid={`employee-item-${emp.id}`}
                  className="flex items-center gap-4 p-4 rounded-2xl animate-slide-up"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <div className="relative flex-shrink-0">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-sm bg-gradient-to-br ${GRAD[idx % GRAD.length]}`}>
                      {initials}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
                      style={{ background: statusColor, borderColor: 'var(--color-surface)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold" style={{ color: 'var(--color-text)' }}>{emp.full_name}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
                      {emp.designation || 'Staff'} · {emp.emp_id || 'ID Pending'}
                    </p>
                    <span className="status-pill mt-1 text-xs inline-flex capitalize"
                      style={{ background: `${statusColor}18`, color: statusColor }}>
                      {emp.status || 'Active'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {emp.role === 'admin' && (
                      <span className="status-pill text-xs" style={{ background: 'rgba(109,40,217,0.1)', color: 'var(--primary)' }}>Admin</span>
                    )}
                    <Link to={`/employees/${emp.id}`} data-testid={`manage-employee-${emp.id}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-primary/10"
                      style={{ color: 'var(--primary)' }}>
                      <span className="material-symbols-outlined sz-18">manage_accounts</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Employee Modal */}
      {showNewModal && (
        <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Add Staff Member</h3>
              <button onClick={() => setShowNewModal(false)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <div className="space-y-3">
              <input className="vp-input" placeholder="Full Name *" value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              <input className="vp-input" placeholder="Mobile Number * (login)" type="tel"
                value={form.phone_number} onChange={e => setForm(f => ({ ...f, phone_number: e.target.value }))} />
              <input className="vp-input" placeholder="Designation (e.g., Press Operator)"
                value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} />
              <input className="vp-input" placeholder="Employee ID (e.g., VP-EMP-001)"
                value={form.emp_id} onChange={e => setForm(f => ({ ...f, emp_id: e.target.value }))} />
              <div className="flex gap-3">
                {['employee', 'admin'].map(r => (
                  <button key={r} onClick={() => setForm(f => ({ ...f, role: r }))}
                    className="flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-colors"
                    style={form.role === r
                      ? { background: 'var(--primary)', color: 'white' }
                      : { background: 'var(--color-bg)', color: 'var(--color-text-sub)', border: '1px solid var(--color-border)' }}>
                    {r}
                  </button>
                ))}
              </div>
              <div className="p-3 rounded-xl text-xs" style={{ background: 'rgba(109,40,217,0.06)', color: 'var(--color-text-sub)' }}>
                Default password: VP[last 4 digits]@2024
              </div>
              <button onClick={handleCreate} disabled={saving}
                className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: saving ? 'rgba(109,40,217,0.7)' : 'var(--primary)' }}>
                {saving ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
