'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { getMyOrders } from '@/lib/api';
import { Order } from '@/lib/types';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

export default function MyOrdersPage() {
  const { customer, isLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !customer) router.push('/account');
  }, [customer, isLoading]);

  useEffect(() => {
    if (customer) {
      getMyOrders().then(({ data }) => setOrders(data)).finally(() => setLoading(false));
    }
  }, [customer]);

  if (isLoading || loading) return <div className="min-h-screen bg-cream flex items-center justify-center"><div className="loading-spinner" /></div>;

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-2xl text-charcoal">My Orders</h1>
            <p className="text-sm text-warm-gray mt-1">Hi {customer?.name}!</p>
          </div>
          <Link href="/" className="text-sm text-brand hover:underline">← Continue shopping</Link>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-warm-border">
            <p className="text-warm-gray text-lg mb-4">No orders yet</p>
            <Link href="/products" className="btn-primary px-6 py-3">Shop now</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-warm-border p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="font-medium text-charcoal">#{order.order_number}</p>
                    <p className="text-sm text-warm-gray mt-0.5">
                      {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                    <p className="font-semibold text-charcoal">₹{order.total.toLocaleString('en-IN')}</p>
                  </div>
                </div>
                <div className="text-sm text-warm-gray mb-4">
                  {order.items.map((item, i) => (
                    <span key={i}>{item.product_name} ×{item.quantity}{i < order.items.length - 1 ? ', ' : ''}</span>
                  ))}
                </div>
                <Link href={`/track/${order.order_number}`} className="text-sm text-brand hover:underline font-medium">
                  Track order →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
