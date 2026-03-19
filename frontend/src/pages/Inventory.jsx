import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

import toast from 'react-hot-toast';

function CriticalAlertBanner({ items }) {
  if (!items.length) return null;
  return (
    <div className="rounded-2xl p-4 animate-slide-up"
      style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="material-symbols-outlined sz-18 animate-pulse" style={{ color: '#ef4444' }}>warning</span>
        <p className="text-sm font-bold" style={{ color: '#ef4444' }}>Critical Stock Alerts ({items.length})</p>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
        {items.map(item => {
          const pct = item.low_stock_warning_level > 0
            ? Math.round((item.current_stock_quantity / item.low_stock_warning_level) * 100)
            : 0;
          return (
            <div key={item.id} className="flex-shrink-0 w-36 rounded-xl p-3 animate-pulse-red"
              style={{ background: 'var(--color-surface)', border: '1px solid rgba(239,68,68,0.3)' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="material-symbols-outlined sz-16" style={{ color: '#ef4444' }}>inventory_2</span>
                <span className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                  Critical
                </span>
              </div>
              <p className="text-xs font-bold truncate" style={{ color: 'var(--color-text)' }}>{item.item_name}</p>
              <p className="text-lg font-bold mt-1" style={{ color: '#ef4444' }}>
                {item.current_stock_quantity}
                <span className="text-xs font-normal ml-1" style={{ color: 'var(--color-text-sub)' }}>{item.unit_type}</span>
              </p>
              <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(239,68,68,0.15)' }}>
                <div className="h-full rounded-full bg-red-500" style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Inventory() {
  const [activeTab, setActiveTab] = useState('materials');
  const [inventory, setInventory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showItemModal, setShowItemModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(null);
  const [itemForm, setItemForm] = useState({ item_name: '', unit_type: 'Sheets', current_stock_quantity: 0, low_stock_warning_level: 0 });
  const [supplierForm, setSupplierForm] = useState({ vendor_name: '', contact_number: '', materials_supplied: '', pending_payable: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const [invRes, supRes] = await Promise.all([
      supabase.from('inventory').select('*').order('item_name'),
      supabase.from('suppliers').select('*').order('vendor_name'),
    ]);
    setInventory(invRes.data || []);
    setSuppliers(supRes.data || []);
    setLoading(false);
  }

  async function addItem() {
    if (!itemForm.item_name) { toast.error('Item name required'); return; }
    setSaving(true);
    const { error } = await supabase.from('inventory').insert(itemForm);
    if (error) toast.error(error.message);
    else { toast.success('Material added!'); setShowItemModal(false); setItemForm({ item_name: '', unit_type: 'Sheets', current_stock_quantity: 0, low_stock_warning_level: 0 }); await fetchData(); }
    setSaving(false);
  }

  async function updateStock(id, qty) {
    const { error } = await supabase.from('inventory').update({ current_stock_quantity: qty }).eq('id', id);
    if (error) toast.error(error.message);
    else { toast.success('Stock updated!'); setShowEditModal(null); await fetchData(); }
  }

  async function addSupplier() {
    if (!supplierForm.vendor_name) { toast.error('Vendor name required'); return; }
    setSaving(true);
    const { error } = await supabase.from('suppliers').insert(supplierForm);
    if (error) toast.error(error.message);
    else { toast.success('Supplier added!'); setShowSupplierModal(false); setSupplierForm({ vendor_name: '', contact_number: '', materials_supplied: '', pending_payable: 0 }); await fetchData(); }
    setSaving(false);
  }

  const criticalItems = inventory.filter(i => i.current_stock_quantity <= i.low_stock_warning_level);
  const filteredInv = inventory.filter(i => i.item_name.toLowerCase().includes(search.toLowerCase()));
  const filteredSup = suppliers.filter(s => s.vendor_name.toLowerCase().includes(search.toLowerCase()) || s.materials_supplied?.toLowerCase().includes(search.toLowerCase()));

  const INV_COLORS = ['var(--primary)', '#8b5cf6', '#f97316', '#22c55e', '#06b6d4', '#ec4899'];

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="inventory-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Warehouse</p>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Inventory</h1>
        </div>
        <button
          onClick={() => activeTab === 'materials' ? setShowItemModal(true) : setShowSupplierModal(true)}
          data-testid="add-inventory-btn"
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm active:scale-95"
          style={{ background: 'var(--gradient-primary)', boxShadow: 'var(--shadow-primary)' }}>
          <span className="material-symbols-outlined sz-18">add</span>
          Add {activeTab === 'materials' ? 'Material' : 'Supplier'}
        </button>
      </div>

      <div className="px-5 lg:px-8 py-4 space-y-4">
        {/* Critical Alerts */}
        {activeTab === 'materials' && <CriticalAlertBanner items={criticalItems} />}

        {/* Tabs */}
        <div className="flex gap-2">
          {['materials', 'suppliers'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} data-testid={`inv-tab-${tab}`}
              className="px-5 py-2 rounded-xl text-sm font-bold capitalize transition-colors"
              style={activeTab === tab
                ? { background: 'var(--primary)', color: 'white' }
                : { background: 'var(--color-surface)', color: 'var(--color-text-sub)', border: '1px solid var(--color-border)' }}>
              {tab}
              <span className="ml-2 text-xs px-1.5 py-0.5 rounded-full"
                style={{ background: activeTab === tab ? 'rgba(255,255,255,0.25)' : 'var(--color-bg)', color: activeTab === tab ? 'white' : 'var(--color-text-sub)' }}>
                {tab === 'materials' ? inventory.length : suppliers.length}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-sub)' }}>search</span>
          <input className="vp-input pl-9" placeholder={`Search ${activeTab}...`} value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>
        ) : activeTab === 'materials' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 stagger-children">
            {filteredInv.map((item, idx) => {
              const isLow = item.current_stock_quantity <= item.low_stock_warning_level;
              const color = INV_COLORS[idx % INV_COLORS.length];
              const pct = item.low_stock_warning_level > 0
                ? Math.min(100, Math.round(item.current_stock_quantity / item.low_stock_warning_level * 100))
                : 100;
              return (
                <div key={item.id} data-testid={`inv-item-${item.id}`}
                  className="rounded-2xl p-4 transition-all hover:shadow-md animate-slide-up"
                  style={{ background: 'var(--color-surface)', border: `1px solid ${isLow ? 'rgba(239,68,68,0.3)' : 'var(--color-border)'}` }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
                      <span className="material-symbols-outlined sz-20" style={{ color }}>inventory_2</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="status-pill text-xs"
                        style={isLow
                          ? { background: 'rgba(239,68,68,0.1)', color: '#ef4444' }
                          : { background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
                        {isLow ? 'Low Stock' : 'Healthy'}
                      </span>
                      <button onClick={() => setShowEditModal(item)} data-testid={`edit-stock-${item.id}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-primary/10"
                        style={{ color: 'var(--color-text-sub)' }}>
                        <span className="material-symbols-outlined sz-16">edit</span>
                      </button>
                    </div>
                  </div>
                  <p className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>{item.item_name}</p>
                  <div className="flex items-baseline gap-1 mt-1">
                    <p className="text-2xl font-bold" style={{ color: isLow ? '#ef4444' : 'var(--color-text)' }}>
                      {item.current_stock_quantity}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{item.unit_type}</p>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-sub)' }}>
                    Alert threshold: {item.low_stock_warning_level} {item.unit_type}
                  </p>
                  {/* Stock bar */}
                  <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-bg)' }}>
                    <div className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, background: isLow ? '#ef4444' : '#22c55e' }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3 stagger-children">
            {filteredSup.length === 0 ? (
              <div className="flex flex-col items-center py-16 gap-2">
                <span className="material-symbols-outlined sz-40" style={{ color: 'var(--color-border)' }}>local_shipping</span>
                <p className="text-sm" style={{ color: 'var(--color-text-sub)' }}>No suppliers yet</p>
              </div>
            ) : filteredSup.map((sup, idx) => (
              <div key={sup.id} data-testid={`supplier-item-${sup.id}`}
                className="flex items-center gap-4 p-4 rounded-2xl animate-slide-up"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white flex-shrink-0"
                  style={{ background: INV_COLORS[idx % INV_COLORS.length] }}>
                  {sup.vendor_name.substring(0, 1).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold" style={{ color: 'var(--color-text)' }}>{sup.vendor_name}</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
                    <span className="material-symbols-outlined sz-12 align-middle mr-1">call</span>
                    {sup.contact_number || 'No contact'}
                  </p>
                  {sup.materials_supplied && (
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-sub)' }}>
                      Supplies: {sup.materials_supplied}
                    </p>
                  )}
                </div>
                {(sup.pending_payable || 0) > 0 && (
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-semibold" style={{ color: '#ef4444' }}>Payable</p>
                    <p className="text-sm font-bold" style={{ color: '#ef4444' }}>₹{(sup.pending_payable || 0).toLocaleString('en-IN')}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Material Modal */}
      {showItemModal && (
        <div className="modal-overlay" onClick={() => setShowItemModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Add Raw Material</h3>
              <button onClick={() => setShowItemModal(false)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <div className="space-y-3">
              <input className="vp-input" placeholder="Material Name *" value={itemForm.item_name}
                onChange={e => setItemForm(f => ({ ...f, item_name: e.target.value }))} data-testid="material-name-input" />
              <select className="vp-input" value={itemForm.unit_type} onChange={e => setItemForm(f => ({ ...f, unit_type: e.target.value }))}>
                {['Sheets', 'Sq. Ft.', 'Liters', 'Pieces', 'Rolls', 'Kg', 'Meters'].map(u => <option key={u}>{u}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-sub)' }}>Initial Stock</label>
                  <input type="number" min="0" className="vp-input" value={itemForm.current_stock_quantity}
                    onChange={e => setItemForm(f => ({ ...f, current_stock_quantity: parseFloat(e.target.value) || 0 }))} />
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-sub)' }}>Low Stock Alert Level</label>
                  <input type="number" min="0" className="vp-input" value={itemForm.low_stock_warning_level}
                    onChange={e => setItemForm(f => ({ ...f, low_stock_warning_level: parseFloat(e.target.value) || 0 }))} />
                </div>
              </div>
              <button onClick={addItem} disabled={saving} data-testid="save-material-btn"
                className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: saving ? 'rgba(109,40,217,0.7)' : 'var(--primary)' }}>
                {saving ? 'Saving...' : 'Save Material'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Supplier Modal */}
      {showSupplierModal && (
        <div className="modal-overlay" onClick={() => setShowSupplierModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Add Vendor</h3>
              <button onClick={() => setShowSupplierModal(false)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <div className="space-y-3">
              <input className="vp-input" placeholder="Vendor / Company Name *" value={supplierForm.vendor_name}
                onChange={e => setSupplierForm(f => ({ ...f, vendor_name: e.target.value }))} />
              <input className="vp-input" placeholder="Contact Number" value={supplierForm.contact_number}
                onChange={e => setSupplierForm(f => ({ ...f, contact_number: e.target.value }))} />
              <input className="vp-input" placeholder="Materials Supplied" value={supplierForm.materials_supplied}
                onChange={e => setSupplierForm(f => ({ ...f, materials_supplied: e.target.value }))} />
              <div>
                <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-sub)' }}>Pending Payable (₹)</label>
                <input type="number" min="0" className="vp-input" value={supplierForm.pending_payable}
                  onChange={e => setSupplierForm(f => ({ ...f, pending_payable: parseFloat(e.target.value) || 0 }))} />
              </div>
              <button onClick={addSupplier} disabled={saving}
                className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: saving ? 'rgba(109,40,217,0.7)' : 'var(--primary)' }}>
                {saving ? 'Saving...' : 'Add Supplier'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Stock Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Update Stock</h3>
              <button onClick={() => setShowEditModal(null)} style={{ color: 'var(--color-text-sub)' }}><span className="material-symbols-outlined sz-20">close</span></button>
            </div>
            <p className="text-sm mb-4" style={{ color: 'var(--color-text-sub)' }}>{showEditModal.item_name}</p>
            <input type="number" min="0" className="vp-input mb-4"
              defaultValue={showEditModal.current_stock_quantity}
              id="edit-stock-input" data-testid="update-stock-input" />
            <button
              onClick={() => updateStock(showEditModal.id, parseFloat(document.getElementById('edit-stock-input').value) || 0)}
              className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: 'var(--gradient-primary)' }}>
              Update Stock
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
