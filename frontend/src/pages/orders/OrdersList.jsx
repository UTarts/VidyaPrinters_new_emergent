import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';

const STATUS_CONFIG = {
  Draft: { bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-600 dark:text-gray-400', dot: '#6b7280', border: '#6b728040' },
  Pending: { bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-600 dark:text-orange-400', dot: '#f97316', border: '#f9731640' },
  'Awaiting Approval': { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-600 dark:text-purple-400', dot: '#8b5cf6', border: '#8b5cf640' },
  Printing: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-600 dark:text-blue-400', dot: 'var(--primary)', border: '#1173d440' },
  Ready: { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600 dark:text-green-400', dot: '#22c55e', border: '#22c55e40' },
  Collected: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-600 dark:text-emerald-400', dot: '#10b981', border: '#10b98140' },
};

const FILTERS = ['All', 'In Production', 'Quotes', 'Ready', 'Completed'];

export default function OrdersList() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const navigate = useNavigate();

  useEffect(() => { fetchOrders(); }, []);

  async function fetchOrders() {
    setLoading(true);
    const { data } = await supabase
      .from('orders')
      .select(`*, profiles(full_name, phone_number), order_items(custom_service_name, quantity, total_line_amount)`)
      .order('created_at', { ascending: false });
    setOrders(data || []);
    setLoading(false);
  }

  const filtered = (orders || []).filter(o => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      o.profiles?.full_name?.toLowerCase().includes(q) ||
      o.display_id?.toLowerCase().includes(q) ||
      o.order_items?.[0]?.custom_service_name?.toLowerCase().includes(q);

    if (!matchSearch) return false;
    if (filter === 'All') return true;
    if (filter === 'In Production') return ['Pending', 'Printing', 'Awaiting Approval'].includes(o.status);
    if (filter === 'Quotes') return o.order_type === 'Quotation';
    if (filter === 'Ready') return o.status === 'Ready';
    if (filter === 'Completed') return o.status === 'Collected';
    return true;
  });

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: 'var(--color-bg)' }} data-testid="orders-page">
      {/* Header */}
      <div
        className="sticky top-0 z-20 px-5 lg:px-8 py-4 flex items-center justify-between"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', backdropFilter: 'blur(12px)' }}
      >
        <div>
          <p className="text-xs" style={{ color: 'var(--color-text-sub)' }}>Production Pipeline</p>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            Orders
          </h1>
        </div>
        <Link
          to="/orders/new"
          data-testid="new-order-btn"
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white text-sm transition-transform active:scale-95"
          style={{ background: 'var(--gradient-primary)', boxShadow: 'var(--shadow-primary)' }}
        >
          <span className="material-symbols-outlined sz-18">add</span>
          New Order
        </Link>
      </div>

      <div className="px-5 lg:px-8 py-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <span
            className="material-symbols-outlined sz-18 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--color-text-sub)' }}
          >search</span>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="vp-input pl-9"
            placeholder="Search order ID, client name, or job..."
            data-testid="orders-search"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              data-testid={`filter-${f.toLowerCase().replace(/\s+/g, '-')}`}
              className="flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all"
              style={
                filter === f
                  ? { background: 'var(--primary)', color: 'white', boxShadow: '0 2px 8px rgba(109,40,217,0.3)' }
                  : { background: 'var(--color-surface)', color: 'var(--color-text-sub)', border: '1px solid var(--color-border)' }
              }
            >
              {f}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="vp-spinner" style={{ width: 28, height: 28 }} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <span className="material-symbols-outlined sz-40" style={{ color: 'var(--color-border)' }}>receipt_long</span>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-sub)' }}>No orders found</p>
            <Link
              to="/orders/new"
              className="text-xs font-semibold px-4 py-2 rounded-lg"
              style={{ background: 'rgba(109,40,217,0.1)', color: 'var(--primary)' }}
            >
              Create first order
            </Link>
          </div>
        ) : (
          <div className="space-y-2 stagger-children">
            {filtered.map(order => {
              const cfg = order.order_type === 'Quotation'
                ? { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-600', dot: '#8b5cf6', border: '#8b5cf640' }
                : (STATUS_CONFIG[order.status] || STATUS_CONFIG.Pending);
              const balance = (order.total_amount || 0) - (order.amount_paid || 0);
              const firstItem = order.order_items?.[0]?.custom_service_name || 'Custom Job';
              const extraCount = (order.order_items?.length || 1) - 1;

              return (
                <div
                  key={order.id}
                  onClick={() => navigate(`/orders/${order.id}`)}
                  data-testid={`order-item-${order.id}`}
                  className="animate-slide-up rounded-2xl p-4 cursor-pointer transition-all hover:shadow-md group"
                  style={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderLeft: `4px solid ${cfg.dot}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="text-xs font-bold"
                          style={{ color: cfg.dot, fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          #{order.display_id || order.id.split('-')[0].toUpperCase()}
                        </span>
                        <span
                          className="status-pill"
                          style={{ background: `${cfg.dot}18`, color: cfg.dot }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ background: cfg.dot }}
                          />
                          {order.order_type === 'Quotation' ? 'Quote' : order.status}
                        </span>
                      </div>
                      <p className="font-semibold truncate" style={{ color: 'var(--color-text)', fontSize: '0.9rem' }}>
                        {firstItem}
                        {extraCount > 0 && (
                          <span className="text-xs ml-1 font-normal" style={{ color: 'var(--color-text-sub)' }}>
                            +{extraCount} more
                          </span>
                        )}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-sub)' }}>
                        {order.profiles?.full_name}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>
                        ₹{(order.total_amount || 0).toLocaleString('en-IN')}
                      </p>
                      {balance > 0 && order.order_type !== 'Quotation' ? (
                        <p className="text-xs font-semibold mt-0.5" style={{ color: '#ef4444' }}>
                          Due: ₹{balance.toLocaleString('en-IN')}
                        </p>
                      ) : order.order_type !== 'Quotation' ? (
                        <p className="text-xs font-semibold mt-0.5" style={{ color: '#22c55e' }}>Paid</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-2 pt-2" style={{ borderTop: '1px solid var(--color-border)' }}>
                    <span className="material-symbols-outlined sz-14" style={{ color: 'var(--color-text-sub)' }}>calendar_today</span>
                    <span className="text-xs" style={{ color: 'var(--color-text-sub)' }}>
                      {format(new Date(order.created_at), 'MMM d, yyyy')}
                    </span>
                    <span className="ml-auto text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                      Open Hub →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
