import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

export default function Services() {
  const [services, setServices] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ service_name: '', base_price: 0, gst_rate: 18, required_inventory_item_id: '', units_consumed_per_order: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const [svcRes, invRes] = await Promise.all([
      supabase.from('services_catalog').select('*, inventory(item_name, unit_type)').order('service_name'),
      supabase.from('inventory').select('id, item_name, unit_type').order('item_name'),
    ]);
    setServices(svcRes.data || []);
    setInventory(invRes.data || []);
    setLoading(false);
  }

  function openAdd() {
    setEditItem(null);
    setForm({ service_name: '', base_price: 0, gst_rate: 18, required_inventory_item_id: '', units_consumed_per_order: 0 });
    setShowModal(true);
  }

  function openEdit(svc) {
    setEditItem(svc);
    setForm({
      service_name: svc.service_name,
      base_price: svc.base_price,
      gst_rate: svc.gst_rate,
      required_inventory_item_id: svc.required_inventory_item_id || '',
      units_consumed_per_order: svc.units_consumed_per_order || 0,
    });
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.service_name) { toast.error('Service name required'); return; }
    setSaving(true);
    const payload = {
      service_name: form.service_name,
      base_price: parseFloat(form.base_price) || 0,
      gst_rate: parseFloat(form.gst_rate) || 18,
      required_inventory_item_id: form.required_inventory_item_id || null,
      units_consumed_per_order: parseFloat(form.units_consumed_per_order) || 0,
    };
    const { error } = editItem
      ? await supabase.from('services_catalog').update(payload).eq('id', editItem.id)
      : await supabase.from('services_catalog').insert(payload);
    if (error) toast.error(error.message);
    else { toast.success(editItem ? 'Updated!' : 'Service added!'); setShowModal(false); await fetchData(); }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this service?')) return;
    await supabase.from('services_catalog').delete().eq('id', id);
    toast.success('Deleted');
    await fetchData();
  }

  const filtered = services.filter(s => s.service_name.toLowerCase().includes(search.toLowerCase()));
  const ICONS = ['print', 'imagesmode', 'style', 'layers', 'sell', 'auto_stories'];
  const COLORS = ['#1173d4', '#8b5cf6', '#f97316', '#22c55e', '#06b6d4', '#ec4899'];

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="services-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Price Catalog</p>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Services</h1>
        </div>
        <button onClick={openAdd} data-testid="add-service-btn"
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm active:scale-95"
          style={{ background: '#1173d4', boxShadow: '0 4px 12px rgba(17,115,212,0.3)' }}>
          <span className="material-symbols-outlined sz-18">add</span>
          Add Service
        </button>
      </div>

      <div className="px-5 lg:px-8 py-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-sub)' }}>search</span>
          <input className="vp-input pl-9" placeholder="Search services..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <span className="material-symbols-outlined sz-40" style={{ color: 'var(--color-border)' }}>sell</span>
            <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No services yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 stagger-children">
            {filtered.map((svc, idx) => {
              const color = COLORS[idx % COLORS.length];
              const icon = ICONS[idx % ICONS.length];
              const priceWithGst = svc.base_price * (1 + svc.gst_rate / 100);
              return (
                <div key={svc.id} data-testid={`service-item-${svc.id}`}
                  className="rounded-2xl p-4 transition-all hover:shadow-md animate-slide-up"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
                      <span className="material-symbols-outlined sz-20" style={{ color }}>{icon}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(svc)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-primary/10 transition-colors"
                        style={{ color: 'var(--color-text-sub)' }}>
                        <span className="material-symbols-outlined sz-16">edit</span>
                      </button>
                      <button onClick={() => handleDelete(svc.id)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 transition-colors"
                        style={{ color: '#ef4444' }}>
                        <span className="material-symbols-outlined sz-16">delete</span>
                      </button>
                    </div>
                  </div>
                  <p className="font-bold" style={{ color: 'var(--color-text)' }}>{svc.service_name}</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-xl font-bold" style={{ color }}>₹{svc.base_price.toLocaleString('en-IN')}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>+ {svc.gst_rate}% GST</p>
                  </div>
                  <p className="text-xs font-semibold mt-1" style={{ color: 'var(--color-text-sub)' }}>
                    Total: ₹{priceWithGst.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </p>
                  <div className="mt-3 pt-3 flex items-center gap-2" style={{ borderTop: '1px solid var(--color-border)' }}>
                    <span className="material-symbols-outlined sz-14" style={{ color: svc.inventory ? '#22c55e' : 'var(--color-text-sub)' }}>
                      inventory_2
                    </span>
                    <p className="text-xs" style={{ color: svc.inventory ? '#22c55e' : 'var(--color-text-sub)' }}>
                      {svc.inventory ? `Linked: ${svc.inventory.item_name}` : 'No inventory link'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
                {editItem ? 'Edit Service' : 'Add Service'}
              </h3>
              <button onClick={() => setShowModal(false)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <div className="space-y-3">
              <input className="vp-input" placeholder="Service Name *" value={form.service_name}
                onChange={e => setForm(f => ({ ...f, service_name: e.target.value }))} data-testid="service-name-input" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-sub)' }}>Base Price (₹)</label>
                  <input type="number" min="0" className="vp-input" value={form.base_price}
                    onChange={e => setForm(f => ({ ...f, base_price: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-sub)' }}>GST Rate</label>
                  <select className="vp-input" value={form.gst_rate} onChange={e => setForm(f => ({ ...f, gst_rate: e.target.value }))}>
                    {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                </div>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
                <p className="text-xs font-bold mb-2" style={{ color: 'var(--color-text-sub)' }}>Smart Inventory Link</p>
                <select className="vp-input mb-2" value={form.required_inventory_item_id}
                  onChange={e => setForm(f => ({ ...f, required_inventory_item_id: e.target.value }))}>
                  <option value="">-- No inventory link --</option>
                  {inventory.map(i => <option key={i.id} value={i.id}>{i.item_name} ({i.unit_type})</option>)}
                </select>
                {form.required_inventory_item_id && (
                  <div>
                    <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-sub)' }}>Units consumed per order</label>
                    <input type="number" min="0" step="0.1" className="vp-input" value={form.units_consumed_per_order}
                      onChange={e => setForm(f => ({ ...f, units_consumed_per_order: e.target.value }))} />
                  </div>
                )}
              </div>
              <button onClick={handleSave} disabled={saving} data-testid="save-service-btn"
                className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: saving ? '#6b9fd4' : '#1173d4' }}>
                {saving ? 'Saving...' : editItem ? 'Update Service' : 'Save Service'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
