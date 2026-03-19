import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

function LineItem({ item, index, services, onUpdate, onRemove }) {
  const subtotal = (item.qty * item.price);
  const gstAmt = subtotal * item.gst / 100;
  const lineTotal = subtotal + gstAmt;

  return (
    <div className="grid grid-cols-12 gap-2 items-start py-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
      {/* Description */}
      <div className="col-span-12 sm:col-span-5">
        <input
          className="vp-input text-sm"
          placeholder="Service / Job description"
          value={item.customName}
          onChange={e => onUpdate(index, 'customName', e.target.value)}
          data-testid={`line-item-name-${index}`}
        />
        {services.length > 0 && (
          <select
            className="vp-input text-xs mt-1"
            value={item.serviceId || ''}
            onChange={e => {
              const svc = services.find(s => s.id === e.target.value);
              if (svc) {
                onUpdate(index, 'serviceId', svc.id);
                onUpdate(index, 'customName', svc.service_name);
                onUpdate(index, 'price', svc.base_price);
                onUpdate(index, 'gst', svc.gst_rate);
              } else {
                onUpdate(index, 'serviceId', '');
              }
            }}
            style={{ color: 'var(--color-text-sub)' }}
          >
            <option value="">-- Pick from catalog --</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.service_name} (₹{s.base_price})</option>)}
          </select>
        )}
      </div>
      {/* Qty */}
      <div className="col-span-3 sm:col-span-2">
        <label className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Qty</label>
        <input type="number" min="1" className="vp-input text-sm" value={item.qty}
          onChange={e => onUpdate(index, 'qty', parseFloat(e.target.value) || 1)}
          data-testid={`line-item-qty-${index}`} />
      </div>
      {/* Unit Price */}
      <div className="col-span-4 sm:col-span-2">
        <label className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Unit Price</label>
        <input type="number" min="0" className="vp-input text-sm" value={item.price}
          onChange={e => onUpdate(index, 'price', parseFloat(e.target.value) || 0)}
          data-testid={`line-item-price-${index}`} />
      </div>
      {/* GST */}
      <div className="col-span-3 sm:col-span-1">
        <label className="text-xs" style={{ color: 'var(--color-text-sub)' }}>GST%</label>
        <select className="vp-input text-sm" value={item.gst}
          onChange={e => onUpdate(index, 'gst', parseFloat(e.target.value))}>
          {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
        </select>
      </div>
      {/* Total + Remove */}
      <div className="col-span-2 sm:col-span-2 flex flex-col items-end gap-1">
        <label className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Total</label>
        <p className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
          ₹{lineTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </p>
        <button onClick={() => onRemove(index)} className="text-xs" style={{ color: '#ef4444' }}>
          <span className="material-symbols-outlined sz-16">delete</span>
        </button>
      </div>
    </div>
  );
}

export default function NewOrder() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [orderType, setOrderType] = useState('Order');
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientBusiness, setNewClientBusiness] = useState('');
  const [items, setItems] = useState([{ customName: '', qty: 1, price: 0, gst: 18, serviceId: null }]);
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [jobNotes, setJobNotes] = useState('');
  const [displayId, setDisplayId] = useState('VP-1001');
  const clientRef = useRef(null);

  useEffect(() => {
    fetchInitialData();
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleOutsideClick(e) {
    if (clientRef.current && !clientRef.current.contains(e.target)) {
      setShowClientDropdown(false);
    }
  }

  async function fetchInitialData() {
    const [clientsRes, servicesRes, orderRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, phone_number, clients_data(business_name, total_dues)').eq('role', 'client').order('full_name'),
      supabase.from('services_catalog').select('id, service_name, base_price, gst_rate').order('service_name'),
      supabase.from('orders').select('display_id').not('display_id', 'is', null).order('display_id', { ascending: false }).limit(1).maybeSingle(),
    ]);
    setClients(clientsRes.data || []);
    setServices(servicesRes.data || []);
    if (orderRes.data?.display_id) {
      const num = parseInt(orderRes.data.display_id.replace('VP-', ''));
      setDisplayId(`VP-${num + 1}`);
    }
  }

  const filteredClients = clients.filter(c =>
    c.full_name?.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.phone_number?.includes(clientSearch) ||
    c.clients_data?.[0]?.business_name?.toLowerCase().includes(clientSearch.toLowerCase())
  );

  function updateItem(index, field, value) {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  function addItem() {
    setItems(prev => [...prev, { customName: '', qty: 1, price: 0, gst: 18, serviceId: null }]);
  }

  function removeItem(index) {
    if (items.length === 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  }

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const totalGst = items.reduce((s, i) => s + (i.qty * i.price * i.gst / 100), 0);
  const grandTotal = subtotal + totalGst - discount;
  const balance = grandTotal - amountPaid;

  async function createNewClient() {
    if (!newClientPhone) { toast.error('Phone number is required'); return; }
    const email = `${newClientPhone.trim()}@vidyaprinters.com`;
    const tempPass = `VP${newClientPhone.slice(-4)}@2024`;
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/create-client`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: newClientName, phone_number: newClientPhone, email, password: tempPass, business_name: newClientBusiness }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Client created!');
        setSelectedClient({ id: data.profile_id, full_name: newClientName, phone_number: newClientPhone });
        setClientSearch(newClientName);
        setShowNewClientForm(false);
        setShowClientDropdown(false);
        await fetchInitialData();
      } else {
        toast.error(data.error || 'Failed to create client');
      }
    } catch {
      toast.error('Server error creating client');
    }
  }

  async function handleSave() {
    if (!selectedClient) { toast.error('Please select a client'); return; }
    if (items.some(i => !i.customName)) { toast.error('All items need a description'); return; }
    setSaving(true);
    try {
      const { data: newOrder, error } = await supabase.from('orders').insert({
        display_id: displayId,
        client_id: selectedClient.id,
        order_type: orderType,
        status: orderType === 'Quotation' ? 'Draft' : 'Pending',
        total_amount: grandTotal,
        gst_amount: totalGst,
        discount_amount: discount,
        amount_paid: amountPaid,
        job_notes: jobNotes || null,
      }).select().single();

      if (error) throw error;

      // Insert line items
      await supabase.from('order_items').insert(items.map(item => ({
        order_id: newOrder.id,
        service_id: item.serviceId || null,
        custom_service_name: item.customName,
        quantity: item.qty,
        unit_price: item.price,
        gst_rate: item.gst,
        total_line_amount: item.qty * item.price * (1 + item.gst / 100),
      })));

      // Update client dues
      if (orderType === 'Order' && balance > 0) {
        const { data: cd } = await supabase.from('clients_data').select('total_dues').eq('profile_id', selectedClient.id).maybeSingle();
        if (cd) {
          await supabase.from('clients_data').update({ total_dues: (cd.total_dues || 0) + balance }).eq('profile_id', selectedClient.id);
        }
      }

      // Deduct inventory for linked services
      for (const item of items) {
        if (item.serviceId) {
          const { data: svc } = await supabase.from('services_catalog').select('required_inventory_item_id, units_consumed_per_order').eq('id', item.serviceId).single();
          if (svc?.required_inventory_item_id) {
            const { data: inv } = await supabase.from('inventory').select('current_stock_quantity').eq('id', svc.required_inventory_item_id).single();
            if (inv) {
              await supabase.from('inventory').update({ current_stock_quantity: inv.current_stock_quantity - (svc.units_consumed_per_order * item.qty) }).eq('id', svc.required_inventory_item_id);
            }
          }
        }
      }

      // Log timeline event
      await supabase.from('timeline_events').insert({
        client_id: selectedClient.id,
        order_id: newOrder.id,
        event_type: 'Status_Change',
        description: `Order ${displayId} created (${orderType})`,
        author_name: profile?.full_name || 'Admin',
      });

      toast.success(`${orderType} ${displayId} created!`);
      navigate(`/orders/${newOrder.id}`);
    } catch (e) {
      toast.error(e.message || 'Failed to create order');
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)' }} data-testid="new-order-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/orders')} className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--color-text-sub)' }}>arrow_back</span>
          </button>
          <div>
            <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Invoice Builder</p>
            <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
              New {orderType}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
            {['Order', 'Quotation'].map(t => (
              <button key={t} onClick={() => setOrderType(t)}
                className="px-3 py-1.5 text-xs font-bold transition-colors"
                style={orderType === t
                  ? { background: 'var(--primary)', color: 'white' }
                  : { background: 'var(--color-surface)', color: 'var(--color-text-sub)' }}>
                {t}
              </button>
            ))}
          </div>
          <button onClick={handleSave} disabled={saving} data-testid="save-order-btn"
            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm transition-transform active:scale-95"
            style={{ background: saving ? 'rgba(109,40,217,0.7)' : 'var(--primary)', boxShadow: '0 4px 12px rgba(109,40,217,0.3)' }}>
            {saving ? <div className="vp-spinner" style={{ borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }} /> : <span className="material-symbols-outlined sz-18">save</span>}
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Invoice Paper */}
        <div className="invoice-paper rounded-2xl overflow-hidden">
          {/* Invoice Header */}
          <div className="px-6 py-5" style={{ background: 'var(--primary)', color: 'white' }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="material-symbols-outlined sz-20 text-white/80">print</span>
                  <p className="font-bold text-lg" style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Vidya Printers</p>
                </div>
                <p className="text-xs text-white/70">Commercial Printing Press</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-white/70 uppercase tracking-widest">{orderType}</p>
                <p className="text-xl font-bold mt-0.5" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{displayId}</p>
                <p className="text-xs text-white/70 mt-1">{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Client Selection */}
            <div ref={clientRef} className="relative">
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-text-sub)' }}>
                Bill To (Client)
              </label>
              {selectedClient ? (
                <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(109,40,217,0.08)', border: '1px solid rgba(109,40,217,0.2)' }}>
                  <div>
                    <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{selectedClient.full_name}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{selectedClient.phone_number}</p>
                  </div>
                  <button onClick={() => { setSelectedClient(null); setClientSearch(''); }} style={{ color: '#ef4444' }}>
                    <span className="material-symbols-outlined sz-18">close</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <span className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-sub)' }}>search</span>
                    <input className="vp-input pl-9" placeholder="Search client by name or phone..."
                      value={clientSearch} onChange={e => { setClientSearch(e.target.value); setShowClientDropdown(true); }}
                      onFocus={() => setShowClientDropdown(true)} data-testid="client-search-input" />
                  </div>
                  {showClientDropdown && (
                    <div className="absolute z-30 w-full mt-1 rounded-xl shadow-xl overflow-hidden"
                      style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                      <button onClick={() => setShowNewClientForm(!showNewClientForm)}
                        className="w-full flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors hover:bg-primary/10"
                        style={{ color: 'var(--primary)', borderBottom: '1px solid var(--color-border)' }}>
                        <span className="material-symbols-outlined sz-18">person_add</span>
                        Add New Client
                      </button>
                      <div className="max-h-48 overflow-y-auto">
                        {filteredClients.length === 0 ? (
                          <p className="text-sm px-4 py-3" style={{ color: 'var(--color-text-sub)' }}>No clients found</p>
                        ) : filteredClients.map(c => (
                          <button key={c.id} onClick={() => { setSelectedClient(c); setClientSearch(c.full_name); setShowClientDropdown(false); }}
                            className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-primary/5 transition-colors text-left">
                            <div>
                              <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{c.full_name}</p>
                              <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>{c.clients_data?.[0]?.business_name || c.phone_number}</p>
                            </div>
                            {(c.clients_data?.[0]?.total_dues || 0) > 0 && (
                              <span className="text-xs font-bold" style={{ color: '#ef4444' }}>
                                Due: ₹{c.clients_data[0].total_dues}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* New Client Form */}
              {showNewClientForm && (
                <div className="mt-2 p-4 rounded-xl space-y-3 animate-slide-up"
                  style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
                  <p className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--color-text-sub)' }}>New Client Details</p>
                  <input className="vp-input" placeholder="Full Name *" value={newClientName} onChange={e => setNewClientName(e.target.value)} />
                  <input className="vp-input" placeholder="Mobile Number * (used as login)" value={newClientPhone} onChange={e => setNewClientPhone(e.target.value)} type="tel" />
                  <input className="vp-input" placeholder="Business Name (optional)" value={newClientBusiness} onChange={e => setNewClientBusiness(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={createNewClient}
                      className="flex-1 py-2 rounded-xl text-sm font-semibold text-white"
                      style={{ background: 'var(--gradient-primary)' }}>
                      Create & Select
                    </button>
                    <button onClick={() => setShowNewClientForm(false)}
                      className="px-4 py-2 rounded-xl text-sm"
                      style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Line Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-sub)' }}>
                  Job Items
                </label>
              </div>
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 12 }}>
                <div className="px-4">
                  {items.map((item, i) => (
                    <LineItem key={i} item={item} index={i} services={services} onUpdate={updateItem} onRemove={removeItem} />
                  ))}
                </div>
                <button onClick={addItem} data-testid="add-line-item-btn"
                  className="w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors hover:bg-primary/5"
                  style={{ color: 'var(--primary)', borderTop: '1px solid var(--color-border)' }}>
                  <span className="material-symbols-outlined sz-18">add</span>
                  Add Line Item
                </button>
              </div>
            </div>

            {/* Totals */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-text-sub)' }}>
                    Job Notes
                  </label>
                  <textarea className="vp-input resize-none" rows={3} placeholder="Special instructions, proofing notes..."
                    value={jobNotes} onChange={e => setJobNotes(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2 rounded-xl p-4" style={{ background: 'var(--color-bg)' }}>
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--color-text-sub)' }}>Subtotal</span>
                  <span style={{ color: 'var(--color-text)' }}>₹{subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--color-text-sub)' }}>GST</span>
                  <span style={{ color: 'var(--color-text)' }}>₹{totalGst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span style={{ color: 'var(--color-text-sub)' }}>Discount</span>
                  <input type="number" min="0" className="vp-input w-28 text-right text-sm py-1"
                    value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} />
                </div>
                <div className="flex justify-between font-bold text-base pt-2" style={{ borderTop: '2px solid var(--color-border)' }}>
                  <span style={{ color: 'var(--color-text)' }}>Grand Total</span>
                  <span style={{ color: 'var(--primary)' }}>₹{grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span style={{ color: 'var(--color-text-sub)' }}>Advance Paid</span>
                  <input type="number" min="0" className="vp-input w-28 text-right text-sm py-1"
                    value={amountPaid} onChange={e => setAmountPaid(parseFloat(e.target.value) || 0)} />
                </div>
                {balance > 0 && (
                  <div className="flex justify-between text-sm font-bold p-2 rounded-lg"
                    style={{ background: 'rgba(239,68,68,0.08)', color: '#ef4444' }}>
                    <span>Balance Due</span>
                    <span>₹{balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                  </div>
                )}
                {balance <= 0 && grandTotal > 0 && (
                  <div className="flex justify-between text-sm font-bold p-2 rounded-lg"
                    style={{ background: 'rgba(34,197,94,0.08)', color: '#22c55e' }}>
                    <span>Fully Paid</span>
                    <span className="material-symbols-outlined sz-18">check_circle</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
