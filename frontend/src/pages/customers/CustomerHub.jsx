import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';

const QUICK_REPLIES = [
  { label: 'Payment Reminder', text: 'Dear {name}, your payment of ₹{due} is pending. Please clear at your earliest convenience. - Vidya Printers' },
  { label: 'Order Ready', text: 'Dear {name}, your order is ready for pickup. Please visit us at your convenience. - Vidya Printers' },
  { label: 'Artwork Needed', text: 'Dear {name}, please share the final artwork file for your print job so we can proceed. - Vidya Printers' },
  { label: 'Order Confirmed', text: 'Dear {name}, your order has been confirmed and is now in production queue. We will notify you when it is ready. - Vidya Printers' },
];

function ChatBubble({ event }) {
  const isSystem = ['Status_Change'].includes(event.event_type);
  const isPayment = event.event_type === 'Payment';

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs"
          style={{ background: 'var(--surface-2)', color: 'var(--text-2)', border: '1px solid var(--border)' }}>
          <span className="material-symbols-outlined sz-12">autorenew</span>
          {event.description} · {format(new Date(event.created_at), 'MMM d')}
        </div>
      </div>
    );
  }
  if (isPayment) {
    return (
      <div className="flex justify-center my-2">
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold"
          style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)' }}>
          <span className="material-symbols-outlined sz-18">payments</span>
          ₹{event.amount?.toLocaleString('en-IN')} received · {format(new Date(event.created_at), 'MMM d')}
        </div>
      </div>
    );
  }
  const isAdmin = event.author_name !== 'Client';
  return (
    <div className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
      {!isAdmin && (
        <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 flex-shrink-0 self-end"
          style={{ background: 'rgba(109,40,217,0.15)' }}>
          <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>C</span>
        </div>
      )}
      <div style={{ maxWidth: '75%' }}>
        <div className={isAdmin ? 'chat-bubble-admin' : 'chat-bubble-client'} style={{ padding: '10px 14px' }}>
          {event.file_url && (
            <div className="mb-2">
              {/\.(jpg|jpeg|png|gif|webp)/i.test(event.file_url) ? (
                <a href={event.file_url} target="_blank" rel="noopener noreferrer">
                  <img src={event.file_url} alt="attachment" className="rounded-xl max-w-full" style={{ maxHeight: '180px', objectFit: 'cover' }} />
                </a>
              ) : (
                <a href={event.file_url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs underline opacity-80">
                  <span className="material-symbols-outlined sz-14">attach_file</span>View file
                </a>
              )}
            </div>
          )}
          {event.description && <p className="text-sm leading-relaxed">{event.description}</p>}
          <p className={`text-xs mt-1 ${isAdmin ? 'text-right' : ''}`}
            style={{ color: isAdmin ? 'rgba(255,255,255,0.6)' : 'var(--text-2)' }}>
            {isAdmin ? event.author_name + ' · ' : ''}{format(new Date(event.created_at), 'h:mm a')}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CustomerHub() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [customer, setCustomer] = useState(null);
  const [clientData, setClientData] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [sending, setSending] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const chatEndRef = useRef(null);

  const daysOverdue = clientData?.total_dues > 0
    ? (() => {
        const lastPayment = timeline.filter(e => e.event_type === 'Payment').sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
        return lastPayment ? differenceInDays(new Date(), new Date(lastPayment.created_at)) : null;
      })()
    : null;

  useEffect(() => { fetchData(); }, [id]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [timeline]);

  async function fetchData() {
    setLoading(true);
    const [profRes, timelineRes, ordersRes] = await Promise.all([
      supabase.from('profiles').select('*, clients_data(*)').eq('id', id).single(),
      supabase.from('timeline_events').select('*').eq('client_id', id).order('created_at'),
      supabase.from('orders').select('*, order_items(custom_service_name)').eq('client_id', id).order('created_at', { ascending: false }),
    ]);
    setCustomer(profRes.data);
    setClientData(profRes.data?.clients_data?.[0]);
    setTimeline(timelineRes.data || []);
    setOrders(ordersRes.data || []);
    setLoading(false);
  }

  async function sendMessage() {
    if (!message.trim() && !pendingAttachment) return;
    setSending(true);
    await supabase.from('timeline_events').insert({
      client_id: id,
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

  function applyQuickReply(template) {
    const text = template
      .replace('{name}', customer?.full_name?.split(' ')[0] || 'Customer')
      .replace('{due}', (clientData?.total_dues || 0).toLocaleString('en-IN'));
    setMessage(text);
  }

  function generateWhatsAppLink(text) {
    const phone = customer?.phone_number?.replace(/\D/g, '');
    const msg = encodeURIComponent(text);
    return `https://wa.me/91${phone}?text=${msg}`;
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="vp-spinner" style={{ width: 28, height: 28 }} /></div>;
  if (!customer) return <div className="flex items-center justify-center min-h-screen"><p style={{ color: 'var(--text-2)' }}>Customer not found</p></div>;

  const dues = clientData?.total_dues || 0;
  const activeOrders = orders.filter(o => !['Collected', 'Delivered'].includes(o.status));
  const pastOrders = orders.filter(o => ['Collected', 'Delivered'].includes(o.status));
  const totalSpent = orders.reduce((s, o) => s + (o.amount_paid || 0), 0);

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--bg)' }} data-testid="customer-hub-page">
      {/* Header */}
      <div className="px-4 py-3 z-20"
        style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/customers')}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <span className="material-symbols-outlined sz-18" style={{ color: 'var(--text-2)' }}>arrow_back</span>
          </button>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-white"
            style={{ background: 'var(--gradient-primary)' }}>
            {customer.full_name?.substring(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold" style={{ color: 'var(--text)' }}>{customer.full_name}</p>
            <p className="text-xs" style={{ color: 'var(--text-2)' }}>
              {clientData?.business_name || customer.phone_number}
            </p>
          </div>
          <button onClick={() => setShowDrawer(true)} data-testid="open-drawer-btn"
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{
              background: dues > 0 ? 'rgba(239,68,68,0.1)' : 'var(--bg)',
              color: dues > 0 ? '#ef4444' : 'var(--text)',
              border: '1px solid var(--border)',
            }}>
            <span className="material-symbols-outlined sz-16">{dues > 0 ? 'account_balance_wallet' : 'info'}</span>
            {dues > 0 ? `₹${dues.toLocaleString('en-IN')}` : 'Info'}
          </button>
        </div>

        {/* Dues Alert */}
        {dues > 0 && (
          <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <span className="material-symbols-outlined sz-16" style={{ color: '#ef4444' }}>warning</span>
            <p className="text-xs font-semibold flex-1" style={{ color: '#ef4444' }}>
              ₹{dues.toLocaleString('en-IN')} outstanding
              {daysOverdue && daysOverdue > 15 && (
                <span className="ml-1 font-bold"> · {daysOverdue} days overdue</span>
              )}
            </p>
            <Link to="/orders/new" className="text-xs font-bold px-2 py-0.5 rounded-lg"
              style={{ background: '#ef4444', color: 'white' }}>
              New Order
            </Link>
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {timeline.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(109,40,217,0.08)' }}>
              <span className="material-symbols-outlined sz-32" style={{ color: 'var(--primary)' }}>chat</span>
            </div>
            <p className="font-semibold" style={{ color: 'var(--text)' }}>Start the conversation</p>
            <p className="text-sm text-center" style={{ color: 'var(--text-2)' }}>
              All notes, payments, and status updates will appear here.
            </p>
          </div>
        ) : (
          <>
            {timeline.map((event, i) => {
              const showDate = i === 0 || format(new Date(timeline[i-1].created_at), 'yyyy-MM-dd') !== format(new Date(event.created_at), 'yyyy-MM-dd');
              return (
                <React.Fragment key={event.id}>
                  {showDate && (
                    <div className="flex justify-center">
                      <span className="text-xs px-3 py-1 rounded-full"
                        style={{ background: 'var(--border)', color: 'var(--text-2)' }}>
                        {format(new Date(event.created_at), 'EEEE, MMMM d')}
                      </span>
                    </div>
                  )}
                  <ChatBubble event={event} />
                </React.Fragment>
              );
            })}
          </>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Reply Chips */}
      <div className="px-4 pb-2 overflow-x-auto scrollbar-hide flex gap-2"
        style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', paddingTop: '8px' }}>
        {QUICK_REPLIES.map(qr => (
          <button key={qr.label} onClick={() => applyQuickReply(qr.text)}
            className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
            style={{ background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
            {qr.label}
          </button>
        ))}
      </div>

      {/* Pending attachment preview */}
      {pendingAttachment && (
        <div className="px-4 py-2 flex items-center gap-2"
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
      <div className="px-4 py-3 flex items-end gap-2"
        style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
        <ImageUpload
          onUpload={(result) => setPendingAttachment(result)}
          accept="image/*,application/pdf"
        />
        <textarea value={message} onChange={e => setMessage(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          className="vp-input flex-1 resize-none" rows={2}
          placeholder="Add note or update..." data-testid="customer-message-input" />
        {message.trim() && customer?.phone_number && (
          <a href={generateWhatsAppLink(message)} target="_blank" rel="noopener noreferrer"
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: '#25d366' }} title="Send via WhatsApp">
            <span className="text-white text-sm font-bold">WA</span>
          </a>
        )}
        <button onClick={sendMessage}
          disabled={sending || (!message.trim() && !pendingAttachment)}
          data-testid="send-customer-message-btn"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0 transition-transform active:scale-95"
          style={{
            background: (message.trim() || pendingAttachment) ? 'var(--gradient-primary)' : 'var(--border)',
            cursor: (message.trim() || pendingAttachment) ? 'pointer' : 'not-allowed',
            boxShadow: (message.trim() || pendingAttachment) ? '0 2px 8px rgba(109,40,217,0.3)' : 'none',
          }}>
          {sending ? <div className="vp-spinner" style={{ borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }} />
            : <span className="material-symbols-outlined sz-18">send</span>}
        </button>
      </div>

      {/* Financial Drawer */}
      {showDrawer && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={() => setShowDrawer(false)} />
          <div className="fixed right-0 top-0 h-full z-50 w-full max-w-sm animate-slide-in-right overflow-y-auto"
            style={{ background: 'var(--surface)', borderLeft: '1px solid var(--border)' }}>
            <div className="p-5">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-lg" style={{ color: 'var(--text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
                  Financial Snapshot
                </h3>
                <button onClick={() => setShowDrawer(false)} style={{ color: 'var(--text-2)' }}>
                  <span className="material-symbols-outlined sz-24">close</span>
                </button>
              </div>

              {/* Client Info */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-lg"
                  style={{ background: 'var(--gradient-primary)' }}>
                  {customer.full_name?.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold" style={{ color: 'var(--text)' }}>{customer.full_name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-2)' }}>{customer.phone_number}</p>
                  {clientData?.business_name && <p className="text-xs" style={{ color: 'var(--text-2)' }}>{clientData.business_name}</p>}
                </div>
              </div>

              {/* Financial Cards */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                {[
                  { label: 'Pending Dues', value: `₹${dues.toLocaleString('en-IN')}`, color: dues > 0 ? '#ef4444' : '#22c55e', icon: 'account_balance_wallet' },
                  { label: 'Total Spent', value: `₹${totalSpent.toLocaleString('en-IN')}`, color: 'var(--primary)', icon: 'payments' },
                  { label: 'Total Orders', value: orders.length, color: '#8b5cf6', icon: 'receipt_long' },
                  { label: 'Active Jobs', value: activeOrders.length, color: '#f97316', icon: 'pending_actions' },
                ].map(s => (
                  <div key={s.label} className="p-3 rounded-xl"
                    style={{ background: `${s.color}15`.replace('var(--primary)', 'rgba(109,40,217,'), border: `1px solid ${s.color}30`.replace('var(--primary)', 'rgba(109,40,217,0.3)') }}>
                    <span className="material-symbols-outlined sz-18" style={{ color: s.color }}>{s.icon}</span>
                    <p className="text-base font-bold mt-1" style={{ color: s.color }}>{s.value}</p>
                    <p className="text-xs" style={{ color: 'var(--text-2)' }}>{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Overdue Warning */}
              {daysOverdue && daysOverdue > 15 && (
                <div className="p-3 rounded-xl mb-4"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined sz-18" style={{ color: '#ef4444' }}>warning</span>
                    <p className="text-sm font-bold" style={{ color: '#ef4444' }}>
                      {daysOverdue} days since last payment
                    </p>
                  </div>
                </div>
              )}

              {/* Active Orders */}
              {activeOrders.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--text-2)' }}>Active Orders</p>
                  <div className="space-y-2">
                    {activeOrders.map(o => (
                      <Link key={o.id} to={`/orders/${o.id}`} onClick={() => setShowDrawer(false)}
                        className="flex items-center justify-between p-3 rounded-xl transition-colors"
                        style={{ background: 'var(--bg)', border: '1px solid var(--border)', textDecoration: 'none' }}>
                        <div>
                          <p className="text-xs font-bold" style={{ color: 'var(--primary)', fontFamily: 'JetBrains Mono' }}>
                            {o.display_id || `#${o.id.split('-')[0].toUpperCase()}`}
                          </p>
                          <p className="text-xs" style={{ color: 'var(--text-2)' }}>
                            {o.order_items?.[0]?.custom_service_name || 'Custom Job'}
                          </p>
                        </div>
                        <span className="status-pill text-xs"
                          style={{ background: 'rgba(109,40,217,0.1)', color: 'var(--primary)' }}>
                          {o.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Past Orders */}
              {pastOrders.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--text-2)' }}>Order History</p>
                  <div className="space-y-1">
                    {pastOrders.slice(0, 5).map(o => (
                      <Link key={o.id} to={`/orders/${o.id}`} onClick={() => setShowDrawer(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg transition-colors"
                        style={{ color: 'var(--text)', textDecoration: 'none' }}>
                        <span className="text-xs font-mono" style={{ color: 'var(--primary)' }}>
                          {o.display_id || `#${o.id.split('-')[0].toUpperCase()}`}
                        </span>
                        <span className="text-xs" style={{ color: '#22c55e' }}>₹{(o.total_amount || 0).toLocaleString('en-IN')}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
