import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { downloadOrderPDF } from '../../lib/pdfGenerator';

const STATUS_FLOW = ['Pending', 'Awaiting Approval', 'Printing', 'Ready', 'Collected'];
const STATUS_COLORS = {
  Pending: '#f97316', 'Awaiting Approval': '#8b5cf6', Printing: '#6D28D9', Ready: '#22c55e', Collected: '#10b981', Draft: '#6b7280',
};

function ChatBubble({ event }) {
  const isSystem = ['Status_Change', 'Material_Log'].includes(event.event_type);
  const isPayment = event.event_type === 'Payment';
  if (isSystem) {
    return (
      <div className="flex justify-center">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs"
          style={{ background: 'var(--surface-2)', color: 'var(--text-2)', border: '1px solid var(--border)' }}>
          <span className="material-symbols-outlined sz-14">{event.event_type === 'Payment' ? 'payments' : 'autorenew'}</span>
          {event.description}
          <span className="opacity-50">· {format(new Date(event.created_at), 'h:mm a')}</span>
        </div>
      </div>
    );
  }
  if (isPayment) {
    return (
      <div className="flex justify-center">
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
          style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)' }}>
          <span className="material-symbols-outlined sz-18">payments</span>
          Payment Received: ₹{event.amount?.toLocaleString('en-IN')} · {format(new Date(event.created_at), 'MMM d, h:mm a')}
        </div>
      </div>
    );
  }
  const isAdmin = event.author_name !== 'Client';
  return (
    <div className={`flex ${isAdmin ? 'justify-end' : 'justify-start'} animate-slide-up`}>
      <div style={{ maxWidth: '75%' }}>
        {!isAdmin && <p className="text-xs mb-1 ml-2" style={{ color: 'var(--text-2)' }}>{event.author_name}</p>}
        <div className={isAdmin ? 'chat-bubble-admin' : 'chat-bubble-client'} style={{ padding: '10px 14px' }}>
          {event.file_url && (
            <div className="mb-2">
              {/\.(jpg|jpeg|png|gif|webp)/i.test(event.file_url) ? (
                <a href={event.file_url} target="_blank" rel="noopener noreferrer">
                  <img src={event.file_url} alt="attachment" className="rounded-xl max-w-full" style={{ maxHeight: '200px', objectFit: 'cover' }} />
                </a>
              ) : (
                <a href={event.file_url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs underline mb-1 opacity-80">
                  <span className="material-symbols-outlined sz-14">attach_file</span>View attachment
                </a>
              )}
            </div>
          )}
          {event.description && <p className="text-sm leading-relaxed">{event.description}</p>}
          <p className={`text-xs mt-1 ${isAdmin ? 'text-right' : ''}`}
            style={{ color: isAdmin ? 'rgba(255,255,255,0.6)' : 'var(--text-2)' }}>
            {format(new Date(event.created_at), 'h:mm a')}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function OrderHub() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [order, setOrder] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('timeline');
  const [message, setMessage] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);
  const [showMatModal, setShowMatModal] = useState(false);
  const [selInvId, setSelInvId] = useState('');
  const [matQty, setMatQty] = useState(1);
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => { fetchData(); }, [id]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [timeline]);

  async function fetchData() {
    setLoading(true);
    const [orderRes, timelineRes, matRes, invRes] = await Promise.all([
      supabase.from('orders').select('*, profiles(id, full_name, phone_number), order_items(id, custom_service_name, quantity, unit_price, total_line_amount, gst_rate)').eq('id', id).single(),
      supabase.from('timeline_events').select('*').eq('order_id', id).order('created_at'),
      supabase.from('order_materials_used').select('*, inventory(item_name, unit_type)').eq('order_id', id).order('logged_at', { ascending: false }),
      supabase.from('inventory').select('id, item_name, unit_type, current_stock_quantity').order('item_name'),
    ]);
    setOrder(orderRes.data);
    setTimeline(timelineRes.data || []);
    setMaterials(matRes.data || []);
    setInventory(invRes.data || []);
    setLoading(false);
  }

  async function sendMessage() {
    if (!message.trim() && !pendingAttachment) return;
    setSending(true);
    await supabase.from('timeline_events').insert({
      client_id: order.client_id,
      order_id: id,
      event_type: 'Note',
      description: message.trim() || (pendingAttachment ? 'Shared a file' : ''),
      author_name: profile?.full_name || 'Admin',
      file_url: pendingAttachment?.url || null,
    });
    setMessage('');
    setPendingAttachment(null);
    await fetchData();
    setSending(false);
  }

  async function updateStatus(newStatus) {
    if (newStatus === 'Printing' && order.status === 'Awaiting Approval') {
      const approved = timeline.some(e => e.event_type === 'Status_Change' && e.description?.includes('approved'));
      if (!approved) {
        const confirm = window.confirm('Artwork has not been approved. Move to Printing anyway?');
        if (!confirm) return;
      }
    }
    await supabase.from('orders').update({ status: newStatus }).eq('id', id);
    await supabase.from('timeline_events').insert({
      client_id: order.client_id, order_id: id,
      event_type: 'Status_Change', description: `Status updated to: ${newStatus}`,
      author_name: profile?.full_name || 'Admin',
    });
    toast.success(`Status → ${newStatus}`);
    await fetchData();
  }

  async function recordPayment() {
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return; }
    const newPaid = (order.amount_paid || 0) + amount;
    await supabase.from('orders').update({ amount_paid: newPaid }).eq('id', id);
    const { data: cd } = await supabase.from('clients_data').select('total_dues').eq('profile_id', order.client_id).maybeSingle();
    if (cd) {
      await supabase.from('clients_data').update({ total_dues: Math.max(0, (cd.total_dues || 0) - amount) }).eq('profile_id', order.client_id);
    }
    await supabase.from('timeline_events').insert({
      client_id: order.client_id, order_id: id,
      event_type: 'Payment', description: `Payment received: ₹${amount.toLocaleString('en-IN')}`,
      amount, author_name: profile?.full_name || 'Admin',
    });
    toast.success('Payment recorded!');
    setShowPayModal(false); setPayAmount('');
    await fetchData();
  }

  async function logMaterial() {
    if (!selInvId || matQty <= 0) { toast.error('Select material and qty'); return; }
    const inv = inventory.find(i => i.id === selInvId);
    if (inv.current_stock_quantity < matQty) { toast.error('Insufficient stock'); return; }
    await supabase.from('order_materials_used').insert({ order_id: id, inventory_id: selInvId, quantity_used: matQty });
    await supabase.from('inventory').update({ current_stock_quantity: inv.current_stock_quantity - matQty }).eq('id', selInvId);
    await supabase.from('timeline_events').insert({
      client_id: order.client_id, order_id: id,
      event_type: 'Material_Log', description: `Used ${matQty} ${inv.unit_type} of ${inv.item_name}`,
      author_name: profile?.full_name || 'Admin',
    });
    toast.success('Material logged!');
    setShowMatModal(false); setSelInvId(''); setMatQty(1);
    await fetchData();
  }

  function handleDownloadPDF() {
    if (!order) return;
    try {
      downloadOrderPDF(order, order.order_items || [], order.profiles?.full_name, order.profiles?.phone_number);
      toast.success('PDF downloaded!');
    } catch (e) {
      toast.error('PDF generation failed');
    }
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>;
  if (!order) return <div className="flex items-center justify-center min-h-screen"><p style={{ color: 'var(--text-2)' }}>Order not found</p></div>;

  const balance = (order.total_amount || 0) - (order.amount_paid || 0);
  const statusColor = STATUS_COLORS[order.status] || '#6b7280';
  const currentIdx = STATUS_FLOW.indexOf(order.status);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }} data-testid="order-hub-page">
      {/* Header */}
      <div className="sticky top-0 z-20 px-4 lg:px-8 py-3"
        style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/orders')} data-testid="back-btn"
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--text-2)' }}>arrow_back</span>
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-bold text-sm" style={{ color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace' }}>
                {order.display_id || `#${id.split('-')[0].toUpperCase()}`}
              </p>
              <span className="status-pill text-xs" style={{ background: `${statusColor}20`, color: statusColor }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor }} />
                {order.status}
              </span>
            </div>
            <p className="text-xs truncate" style={{ color: 'var(--text-2)' }}>{order.profiles?.full_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleDownloadPDF} data-testid="download-pdf-btn"
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold"
              style={{ background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)' }}>
              <span className="material-symbols-outlined sz-14">picture_as_pdf</span>
              PDF
            </button>
            <button onClick={() => setShowPayModal(true)} data-testid="record-payment-btn"
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white"
              style={{ background: '#22c55e' }}>
              <span className="material-symbols-outlined sz-14">payments</span>
              Pay
            </button>
            <Link to={`/customers/${order.client_id}`}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}>
              <span className="material-symbols-outlined sz-14">person</span>
              Client
            </Link>
          </div>
        </div>

        {/* Order Summary Strip */}
        <div className="flex gap-4 mt-2 overflow-x-auto scrollbar-hide">
          <div className="flex-shrink-0 text-center">
            <p className="text-xs" style={{ color: 'var(--text-2)' }}>Total</p>
            <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>₹{(order.total_amount || 0).toLocaleString('en-IN')}</p>
          </div>
          <div className="flex-shrink-0 text-center">
            <p className="text-xs" style={{ color: 'var(--text-2)' }}>Paid</p>
            <p className="text-sm font-bold" style={{ color: '#22c55e' }}>₹{(order.amount_paid || 0).toLocaleString('en-IN')}</p>
          </div>
          {balance > 0 && (
            <div className="flex-shrink-0 text-center">
              <p className="text-xs" style={{ color: 'var(--text-2)' }}>Due</p>
              <p className="text-sm font-bold" style={{ color: '#ef4444' }}>₹{balance.toLocaleString('en-IN')}</p>
            </div>
          )}
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1 mt-3">
          {['timeline', 'materials', 'details'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} data-testid={`tab-${tab}`}
              className="px-4 py-1.5 rounded-xl text-xs font-bold capitalize transition-all"
              style={activeTab === tab
                ? { background: 'var(--gradient-primary)', color: 'white', boxShadow: '0 2px 8px rgba(109,40,217,0.3)' }
                : { background: 'var(--bg)', color: 'var(--text-2)' }}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Status Bar */}
      <div className="px-4 py-3 overflow-x-auto scrollbar-hide"
        style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-1 min-w-max">
          {STATUS_FLOW.map((s, i) => {
            const done = i < currentIdx;
            const active = i === currentIdx;
            const sc = STATUS_COLORS[s];
            return (
              <React.Fragment key={s}>
                <button onClick={() => updateStatus(s)} data-testid={`status-btn-${s}`}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all"
                  style={{
                    background: active ? `${sc}20` : done ? 'rgba(34,197,94,0.12)' : 'var(--bg)',
                    color: active ? sc : done ? '#22c55e' : 'var(--text-2)',
                    border: `1px solid ${active ? sc : done ? '#22c55e' : 'var(--border)'}`,
                  }}>
                  {done && <span className="material-symbols-outlined sz-12">check</span>}
                  {s}
                </button>
                {i < STATUS_FLOW.length - 1 && (
                  <span className="material-symbols-outlined sz-12" style={{ color: 'var(--border)' }}>arrow_right</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'timeline' && (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {timeline.length === 0 && (
                <div className="flex flex-col items-center py-12 gap-2">
                  <span className="material-symbols-outlined sz-32" style={{ color: 'var(--border)' }}>chat</span>
                  <p className="text-sm" style={{ color: 'var(--text-2)' }}>No activity yet. Add a note to start the timeline.</p>
                </div>
              )}
              {timeline.map(e => <ChatBubble key={e.id} event={e} />)}
              <div ref={chatEndRef} />
            </div>

            {/* Pending attachment preview */}
            {pendingAttachment && (
              <div className="px-4 pt-2 flex items-center gap-2"
                style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1"
                  style={{ background: 'rgba(109,40,217,0.08)', border: '1px solid rgba(109,40,217,0.2)' }}>
                  <span className="material-symbols-outlined sz-16" style={{ color: 'var(--primary)' }}>attach_file</span>
                  <span className="text-xs flex-1 truncate" style={{ color: 'var(--text-2)' }}>
                    {pendingAttachment.url?.split('/').pop() || 'Attachment ready'}
                  </span>
                  <button onClick={() => setPendingAttachment(null)} style={{ color: '#ef4444' }}>
                    <span className="material-symbols-outlined sz-14">close</span>
                  </button>
                </div>
              </div>
            )}

            {/* Message Input */}
            <div className="p-4" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
              <div className="flex items-end gap-2">
                <ImageUpload
                  onUpload={(result) => setPendingAttachment(result)}
                  accept="image/*,application/pdf"
                />
                <textarea value={message} onChange={e => setMessage(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  className="vp-input flex-1 resize-none" rows={2}
                  placeholder="Add a note, update, or instruction..." data-testid="message-input" />
                <button onClick={sendMessage}
                  disabled={sending || (!message.trim() && !pendingAttachment)}
                  data-testid="send-message-btn"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white transition-transform active:scale-95"
                  style={{
                    background: (message.trim() || pendingAttachment) ? 'var(--gradient-primary)' : 'var(--border)',
                    flexShrink: 0,
                    boxShadow: (message.trim() || pendingAttachment) ? '0 2px 8px rgba(109,40,217,0.3)' : 'none',
                  }}>
                  {sending ? <div className="vp-spinner" style={{ borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }} />
                    : <span className="material-symbols-outlined sz-18">send</span>}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="p-4 space-y-4">
            <button onClick={() => setShowMatModal(true)} data-testid="log-material-btn"
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-white"
              style={{ background: 'var(--gradient-primary)', boxShadow: '0 4px 12px rgba(109,40,217,0.3)' }}>
              <span className="material-symbols-outlined sz-18">add</span>
              Log Material Usage
            </button>
            {materials.length === 0 ? (
              <div className="flex flex-col items-center py-12 gap-2">
                <span className="material-symbols-outlined sz-32" style={{ color: 'var(--border)' }}>inventory_2</span>
                <p className="text-sm" style={{ color: 'var(--text-2)' }}>No materials logged yet</p>
              </div>
            ) : materials.map(m => (
              <div key={m.id} className="flex items-center justify-between p-3 rounded-xl"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(109,40,217,0.1)' }}>
                    <span className="material-symbols-outlined sz-16" style={{ color: 'var(--primary)' }}>inventory_2</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{m.inventory?.item_name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-2)' }}>
                      {format(new Date(m.logged_at || m.created_at || Date.now()), 'MMM d, h:mm a')}
                    </p>
                  </div>
                </div>
                <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>
                  {m.quantity_used} {m.inventory?.unit_type}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'details' && (
          <div className="p-4 space-y-4">
            <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
              <div className="px-4 py-3" style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>Job Items</p>
              </div>
              {order.order_items?.map(item => (
                <div key={item.id} className="flex items-center justify-between px-4 py-3"
                  style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                  <p className="text-sm" style={{ color: 'var(--text)' }}>{item.custom_service_name} × {item.quantity}</p>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>₹{(item.total_line_amount || 0).toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
            {order.job_notes && (
              <div className="p-4 rounded-xl" style={{ background: 'rgba(109,40,217,0.06)', border: '1px solid rgba(109,40,217,0.15)' }}>
                <p className="text-xs font-bold mb-1" style={{ color: 'var(--primary)' }}>Job Notes</p>
                <p className="text-sm" style={{ color: 'var(--text)' }}>{order.job_notes}</p>
              </div>
            )}
            <button onClick={handleDownloadPDF}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #D97706, #F59E0B)' }}
              data-testid="download-pdf-details-btn">
              <span className="material-symbols-outlined sz-18">picture_as_pdf</span>
              Download Invoice PDF
            </button>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPayModal && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg" style={{ color: 'var(--text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Record Payment</h3>
              <button onClick={() => setShowPayModal(false)} style={{ color: 'var(--text-2)' }}>
                <span className="material-symbols-outlined sz-20">close</span>
              </button>
            </div>
            <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>
              Balance due: <strong style={{ color: '#ef4444' }}>₹{balance.toLocaleString('en-IN')}</strong>
            </p>
            <input type="number" min="0" max={balance} className="vp-input mb-4"
              placeholder="Amount received (₹)" value={payAmount}
              onChange={e => setPayAmount(e.target.value)} data-testid="payment-amount-input" />
            <button onClick={recordPayment} data-testid="confirm-payment-btn"
              className="w-full py-3 rounded-xl font-semibold text-white"
              style={{ background: '#22c55e' }}>
              Confirm Payment
            </button>
          </div>
        </div>
      )}

      {/* Material Log Modal */}
      {showMatModal && (
        <div className="modal-overlay" onClick={() => setShowMatModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg" style={{ color: 'var(--text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>Log Material Used</h3>
              <button onClick={() => setShowMatModal(false)} style={{ color: 'var(--text-2)' }}>
                <span className="material-symbols-outlined sz-20">close</span>
              </button>
            </div>
            <select className="vp-input mb-3" value={selInvId}
              onChange={e => setSelInvId(e.target.value)} data-testid="material-select">
              <option value="">Select material...</option>
              {inventory.map(i => <option key={i.id} value={i.id}>{i.item_name} (Stock: {i.current_stock_quantity} {i.unit_type})</option>)}
            </select>
            <div className="flex items-center gap-2 mb-4">
              <input type="number" min="0.1" step="0.1" className="vp-input flex-1"
                placeholder="Quantity used" value={matQty}
                onChange={e => setMatQty(parseFloat(e.target.value) || 0)} data-testid="material-qty-input" />
              <span className="text-sm" style={{ color: 'var(--text-2)' }}>
                {inventory.find(i => i.id === selInvId)?.unit_type || 'units'}
              </span>
            </div>
            <button onClick={logMaterial} data-testid="confirm-material-btn"
              className="w-full py-3 rounded-xl font-semibold text-white"
              style={{ background: 'var(--gradient-primary)' }}>
              Log & Deduct from Inventory
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
