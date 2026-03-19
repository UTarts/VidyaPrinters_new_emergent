import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

const PERMISSIONS_SCHEMA = {
  orders: {
    label: 'Orders',
    icon: 'receipt_long',
    color: '#1173d4',
    perms: [
      { key: 'view', label: 'View Orders' },
      { key: 'create', label: 'Create Orders' },
      { key: 'edit_status', label: 'Edit Order Status' },
      { key: 'delete', label: 'Delete Orders' },
      { key: 'record_payment', label: 'Record Payments' },
    ],
  },
  inventory: {
    label: 'Inventory',
    icon: 'inventory_2',
    color: '#f97316',
    perms: [
      { key: 'view', label: 'View Inventory' },
      { key: 'add', label: 'Add/Edit Materials' },
      { key: 'log_waste', label: 'Log Material Usage' },
    ],
  },
  customers: {
    label: 'Customers',
    icon: 'group',
    color: '#22c55e',
    perms: [
      { key: 'view', label: 'View Customers' },
      { key: 'create', label: 'Add Customers' },
      { key: 'send_messages', label: 'Send Messages' },
    ],
  },
  financials: {
    label: 'Financials',
    icon: 'account_balance',
    color: '#8b5cf6',
    perms: [
      { key: 'view_dashboard', label: 'View Financial Dashboard' },
      { key: 'log_expense', label: 'Log Expenses' },
      { key: 'export_gst', label: 'Export GST Report' },
    ],
  },
  catalog: {
    label: 'Services Catalog',
    icon: 'sell',
    color: '#06b6d4',
    perms: [
      { key: 'view', label: 'View Services' },
      { key: 'manage', label: 'Add/Edit Services' },
    ],
  },
};

export default function EmployeeHub() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [activity, setActivity] = useState([]);

  useEffect(() => { fetchData(); }, [id]);

  async function fetchData() {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').eq('id', id).single();
    setEmployee(data);
    setPermissions(data?.permissions || {});
    const { data: acts } = await supabase
      .from('timeline_events')
      .select('*')
      .eq('author_name', data?.full_name)
      .order('created_at', { ascending: false })
      .limit(20);
    setActivity(acts || []);
    setLoading(false);
  }

  function togglePermission(module, perm) {
    setPermissions(prev => ({
      ...prev,
      [module]: {
        ...(prev[module] || {}),
        [perm]: !(prev[module]?.[perm]),
      },
    }));
  }

  async function savePermissions() {
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ permissions }).eq('id', id);
    if (error) toast.error(error.message);
    else toast.success('Permissions saved!');
    setSaving(false);
  }

  async function updateStatus(status) {
    try {
      await supabase.from('profiles').update({ status }).eq('id', id);
      toast.success(`Status updated to ${status}`);
      await fetchData();
    } catch (e) {
      toast.error('Status column not in schema. Please run migration SQL.');
    }
  }

  async function resetPassword() {
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
    const newPass = `VP${employee.phone_number?.slice(-4)}@2024`;
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: id, new_password: newPass }),
      });
      const data = await res.json();
      if (data.success) toast.success(`Password reset to: ${newPass}`);
      else toast.error(data.error || 'Failed to reset');
    } catch { toast.error('Server error'); }
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>;
  if (!employee) return <div className="flex items-center justify-center min-h-screen"><p style={{ color: 'var(--color-text-sub)' }}>Employee not found</p></div>;

  const initials = employee.full_name?.substring(0, 2).toUpperCase() || 'VP';
  const statusColor = employee.status === 'Active' ? '#22c55e' : employee.status === 'On Leave' ? '#eab308' : '#6b7280';

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="employee-hub-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/employees')} className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--color-text-sub)' }}>arrow_back</span>
          </button>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm flex-shrink-0"
            style={{ background: '#1173d4' }}>{initials}</div>
          <div className="flex-1">
            <p className="font-bold" style={{ color: 'var(--color-text)' }}>{employee.full_name}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{employee.designation || 'Staff'} · {employee.emp_id || 'No ID'}</p>
          </div>
          <span className="status-pill text-xs" style={{ background: `${statusColor}18`, color: statusColor }}>{employee.status || 'Active'}</span>
        </div>
        {/* Tabs */}
        <div className="flex gap-2 mt-3">
          {['profile', 'permissions', 'activity'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className="px-4 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors"
              style={activeTab === tab ? { background: '#1173d4', color: 'white' } : { background: 'var(--color-bg)', color: 'var(--color-text-sub)' }}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 lg:px-8 py-6">
        {activeTab === 'profile' && (
          <div className="space-y-4 animate-fade-in">
            <div className="rounded-2xl p-5 space-y-4" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
              {[
                { label: 'Full Name', value: employee.full_name, icon: 'person' },
                { label: 'Mobile', value: employee.phone_number, icon: 'smartphone' },
                { label: 'Designation', value: employee.designation || '—', icon: 'work' },
                { label: 'Employee ID', value: employee.emp_id || '—', icon: 'badge' },
                { label: 'Role', value: employee.role, icon: 'admin_panel_settings' },
                { label: 'Joined', value: employee.created_at ? new Date(employee.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '—', icon: 'calendar_today' },
              ].map(({ label, value, icon }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(17,115,212,0.08)' }}>
                    <span className="material-symbols-outlined sz-16" style={{ color: '#1173d4' }}>{icon}</span>
                  </div>
                  <div>
                    <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{label}</p>
                    <p className="text-sm font-semibold capitalize" style={{ color: 'var(--color-text)' }}>{value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={resetPassword} data-testid="reset-password-btn"
                className="flex items-center justify-center gap-2 p-3 rounded-xl font-semibold text-sm transition-colors"
                style={{ background: 'rgba(17,115,212,0.08)', color: '#1173d4', border: '1px solid rgba(17,115,212,0.2)' }}>
                <span className="material-symbols-outlined sz-18">lock_reset</span>
                Reset Password
              </button>
              <div className="grid grid-cols-1 gap-1.5">
                {['Active', 'On Leave', 'Inactive'].map(s => (
                  <button key={s} onClick={() => updateStatus(s)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                    style={employee.status === s
                      ? { background: '#1173d4', color: 'white' }
                      : { background: 'var(--color-bg)', color: 'var(--color-text-sub)', border: '1px solid var(--color-border)' }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'permissions' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>Configure access rights for {employee.full_name?.split(' ')[0]}</p>
              <button onClick={savePermissions} disabled={saving} data-testid="save-permissions-btn"
                className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm"
                style={{ background: saving ? '#6b9fd4' : '#1173d4' }}>
                {saving ? <div className="vp-spinner" style={{ borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }} /> : null}
                Save
              </button>
            </div>

            {Object.entries(PERMISSIONS_SCHEMA).map(([module, schema]) => (
              <div key={module} className="rounded-2xl p-4" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${schema.color}15` }}>
                    <span className="material-symbols-outlined sz-18" style={{ color: schema.color }}>{schema.icon}</span>
                  </div>
                  <p className="font-bold text-sm" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>{schema.label}</p>
                </div>
                <div className="space-y-2">
                  {schema.perms.map(perm => {
                    const enabled = permissions[module]?.[perm.key] === true;
                    return (
                      <label key={perm.key} className="flex items-center justify-between cursor-pointer py-1.5"
                        data-testid={`perm-${module}-${perm.key}`}>
                        <span className="text-sm" style={{ color: 'var(--color-text)' }}>{perm.label}</span>
                        <div
                          onClick={() => togglePermission(module, perm.key)}
                          className="w-11 h-6 rounded-full relative transition-colors cursor-pointer"
                          style={{ background: enabled ? '#1173d4' : 'var(--color-border)' }}>
                          <div className="absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all"
                            style={{ left: enabled ? '26px' : '4px' }} />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-3 animate-fade-in">
            <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>Recent activity by {employee.full_name?.split(' ')[0]}</p>
            {activity.length === 0 ? (
              <div className="flex flex-col items-center py-12 gap-2">
                <span className="material-symbols-outlined sz-32" style={{ color: 'var(--color-border)' }}>timeline</span>
                <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No activity recorded</p>
              </div>
            ) : activity.map(evt => (
              <div key={evt.id} className="flex items-start gap-3 p-3 rounded-xl"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(17,115,212,0.08)' }}>
                  <span className="material-symbols-outlined sz-16" style={{ color: '#1173d4' }}>
                    {evt.event_type === 'Payment' ? 'payments' : evt.event_type === 'Status_Change' ? 'autorenew' : 'chat'}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm" style={{ color: 'var(--color-text)' }}>{evt.description}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-sub)' }}>
                    {new Date(evt.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
