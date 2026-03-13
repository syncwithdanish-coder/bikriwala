'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getAdminOrders, updateOrderStatus } from '@/lib/api';
import { Order } from '@/lib/types';

const STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800', paid: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800', shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800', cancelled: 'bg-red-100 text-red-800',
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [statusForm, setStatusForm] = useState({ status: '', message: '', tracking_number: '', courier: '', location: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('bw_admin_token')) { router.push('/admin'); return; }
    loadOrders();
  }, [filterStatus]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 50 };
      if (filterStatus) params.status = filterStatus;
      const { data } = await getAdminOrders(params);
      setOrders(data);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  };

  const openUpdate = (order: Order) => {
    setSelectedOrder(order);
    setStatusForm({ status: order.status, message: '', tracking_number: order.tracking_number || '', courier: order.courier || '', location: '' });
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await updateOrderStatus(selectedOrder.order_number, statusForm);
      toast.success('Order updated + customer notified');
      setSelectedOrder(null);
      loadOrders();
    } catch { toast.error('Failed to update order'); }
    finally { setSaving(false); }
  };

  return (
    <main className="min-h-screen bg-warm-bg">
      <div className="flex h-screen">
        <aside className="w-56 bg-charcoal flex flex-col flex-shrink-0">
          <div className="p-6 border-b border-white/10">
            <Link href="/admin" className="font-serif text-xl text-cream">bikriwala</Link>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {[{ href: '/admin', label: 'Dashboard' }, { href: '/admin/products', label: 'Products' }, { href: '/admin/orders', label: 'Orders' }, { href: '/admin/coupons', label: 'Coupons' }].map((item) => (
              <Link key={item.href} href={item.href} className={`block px-3 py-2.5 rounded-lg text-sm transition-colors ${item.href === '/admin/orders' ? 'bg-white/10 text-cream' : 'text-warm-gray hover:bg-white/10 hover:text-cream'}`}>{item.label}</Link>
            ))}
          </nav>
          <div className="p-4"><Link href="/" className="block text-xs text-warm-gray hover:text-cream">← View store</Link></div>
        </aside>

        <div className="flex-1 overflow-auto p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-serif text-2xl text-charcoal">Orders</h2>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-auto text-sm">
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>

          {loading ? <div className="loading-spinner mx-auto" /> : (
            <div className="bg-white rounded-xl border border-warm-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-warm-bg">
                  <tr>{['Order #', 'Customer', 'Items', 'Total', 'Status', 'Date', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-warm-gray">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-warm-border">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-warm-bg/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-medium">#{order.order_number}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-charcoal">{order.customer_name}</p>
                        <p className="text-xs text-warm-gray">{order.customer_phone}</p>
                      </td>
                      <td className="px-4 py-3 text-warm-gray text-xs">{order.items.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</td>
                      <td className="px-4 py-3 font-medium">₹{order.total.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_COLORS[order.status] || ''}`}>{order.status}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-warm-gray">{new Date(order.created_at).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => openUpdate(order)} className="text-brand hover:underline text-xs">Update</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {orders.length === 0 && (
                <div className="text-center py-12 text-warm-gray">No orders found</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Update modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-xl text-charcoal">Update #{selectedOrder.order_number}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-warm-gray hover:text-charcoal">✕</button>
            </div>

            <div className="bg-warm-bg rounded-xl p-4 mb-4 text-sm">
              <p className="font-medium text-charcoal mb-1">{selectedOrder.customer_name}</p>
              <p className="text-warm-gray">{selectedOrder.address_line1}, {selectedOrder.city}, {selectedOrder.state} {selectedOrder.postal_code}</p>
              <p className="text-warm-gray mt-1">{selectedOrder.items.map((i) => `${i.product_name} ×${i.quantity}`).join(' | ')}</p>
            </div>

            <form onSubmit={handleStatusUpdate} className="space-y-4">
              <div>
                <label className="label">New status</label>
                <select required className="input-field" value={statusForm.status} onChange={(e) => setStatusForm((f) => ({ ...f, status: e.target.value }))}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Message to customer</label>
                <input className="input-field" value={statusForm.message} onChange={(e) => setStatusForm((f) => ({ ...f, message: e.target.value }))} placeholder="Your order is being packed and will ship today." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Courier name</label>
                  <input className="input-field" value={statusForm.courier} onChange={(e) => setStatusForm((f) => ({ ...f, courier: e.target.value }))} placeholder="Shiprocket, Delhivery…" />
                </div>
                <div>
                  <label className="label">Tracking number</label>
                  <input className="input-field" value={statusForm.tracking_number} onChange={(e) => setStatusForm((f) => ({ ...f, tracking_number: e.target.value }))} placeholder="SR123456789" />
                </div>
              </div>
              <div>
                <label className="label">Location (optional)</label>
                <input className="input-field" value={statusForm.location} onChange={(e) => setStatusForm((f) => ({ ...f, location: e.target.value }))} placeholder="Mumbai sorting facility" />
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                💬 Customer will receive WhatsApp + email notification automatically
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="btn-primary flex-1 py-3">{saving ? 'Updating…' : 'Update & Notify customer'}</button>
                <button type="button" onClick={() => setSelectedOrder(null)} className="btn-secondary flex-1 py-3">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
