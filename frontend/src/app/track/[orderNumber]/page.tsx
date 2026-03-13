'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { trackOrder } from '@/lib/api';
import { Order } from '@/lib/types';

const STATUS_STEPS = ['pending', 'paid', 'processing', 'shipped', 'delivered'];

const STATUS_ICONS: Record<string, string> = {
  pending: '🕐', paid: '💳', processing: '📦', shipped: '🚚', delivered: '✅', cancelled: '❌',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Order Placed', paid: 'Payment Confirmed', processing: 'Being Prepared',
  shipped: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};

export default function TrackOrderPage({ params }: { params: { orderNumber: string } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    trackOrder(params.orderNumber)
      .then(({ data }) => setOrder(data))
      .catch(() => setError('Order not found. Please check the order number.'))
      .finally(() => setLoading(false));
  }, [params.orderNumber]);

  if (loading) return (
    <div className="min-h-screen bg-cream flex items-center justify-center">
      <div className="loading-spinner" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-warm-gray text-lg mb-4">{error}</p>
        <Link href="/track" className="btn-primary px-6 py-3">Try again</Link>
      </div>
    </div>
  );

  if (!order) return null;

  const currentStep = STATUS_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Link href="/" className="block text-center mb-8">
          <h1 className="font-serif text-2xl text-charcoal">bikriwala</h1>
        </Link>

        <div className="bg-white rounded-2xl border border-warm-border p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-serif text-xl text-charcoal">#{order.order_number}</h2>
              <p className="text-sm text-warm-gray mt-0.5">
                Placed {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-charcoal text-lg">₹{order.total.toLocaleString('en-IN')}</p>
              <p className="text-xs text-warm-gray">{order.items.length} item(s)</p>
            </div>
          </div>

          {/* Progress bar */}
          {!isCancelled && (
            <div className="mb-8">
              <div className="flex items-center justify-between relative">
                <div className="absolute top-4 left-0 right-0 h-0.5 bg-warm-border" />
                <div
                  className="absolute top-4 left-0 h-0.5 bg-brand transition-all duration-500"
                  style={{ width: `${(currentStep / (STATUS_STEPS.length - 1)) * 100}%` }}
                />
                {STATUS_STEPS.map((step, i) => (
                  <div key={step} className="relative flex flex-col items-center gap-2 z-10">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all ${
                      i <= currentStep ? 'bg-brand text-white' : 'bg-white border-2 border-warm-border'
                    }`}>
                      {i <= currentStep ? '✓' : i + 1}
                    </div>
                    <span className="text-xs text-center text-warm-gray hidden sm:block w-16">
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-6 text-center">
              <p className="text-red-700 font-medium">This order has been cancelled</p>
            </div>
          )}

          {order.tracking_number && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
              <p className="text-sm font-medium text-blue-800 mb-1">Tracking info</p>
              <p className="text-sm text-blue-600">
                {order.courier && <span className="font-medium">{order.courier} — </span>}
                {order.tracking_number}
              </p>
            </div>
          )}

          {/* Timeline */}
          {order.tracking_events.length > 0 && (
            <div>
              <h3 className="font-medium text-charcoal mb-4 text-sm">Order timeline</h3>
              <div className="space-y-4">
                {[...order.tracking_events].reverse().map((event, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base flex-shrink-0 ${
                        i === 0 ? 'bg-brand/10' : 'bg-warm-bg'
                      }`}>
                        {STATUS_ICONS[event.status] || '📋'}
                      </div>
                      {i < order.tracking_events.length - 1 && (
                        <div className="w-0.5 h-6 bg-warm-border mt-1" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="font-medium text-sm text-charcoal">{STATUS_LABELS[event.status] || event.status}</p>
                      <p className="text-sm text-warm-gray mt-0.5">{event.message}</p>
                      {event.location && <p className="text-xs text-warm-gray mt-0.5">📍 {event.location}</p>}
                      <p className="text-xs text-warm-gray mt-1">
                        {new Date(event.created_at).toLocaleString('en-IN', {
                          day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl border border-warm-border p-6 mb-6">
          <h3 className="font-medium text-charcoal mb-4 text-sm">Items in this order</h3>
          <div className="space-y-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-charcoal">{item.product_name} <span className="text-warm-gray">×{item.quantity}</span></span>
                <span className="font-medium">₹{item.subtotal.toLocaleString('en-IN')}</span>
              </div>
            ))}
            <div className="border-t border-warm-border pt-3 mt-3 space-y-1 text-sm">
              <div className="flex justify-between text-warm-gray">
                <span>Subtotal</span><span>₹{order.subtotal.toLocaleString('en-IN')}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount {order.coupon_code && `(${order.coupon_code})`}</span>
                  <span>-₹{order.discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-warm-gray">
                <span>Shipping</span>
                <span>{order.shipping_charge === 0 ? 'Free' : `₹${order.shipping_charge}`}</span>
              </div>
              <div className="flex justify-between font-semibold text-charcoal pt-1 border-t border-warm-border">
                <span>Total</span><span>₹{order.total.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Delivery address */}
        <div className="bg-white rounded-2xl border border-warm-border p-6">
          <h3 className="font-medium text-charcoal mb-3 text-sm">Delivering to</h3>
          <p className="text-sm text-charcoal font-medium">{order.customer_name}</p>
          <p className="text-sm text-warm-gray mt-1 leading-relaxed">
            {order.address_line1}{order.address_line2 ? `, ${order.address_line2}` : ''}<br />
            {order.city}, {order.state} — {order.postal_code}
          </p>
          <p className="text-sm text-warm-gray mt-1">{order.customer_phone}</p>
        </div>

        <div className="text-center mt-8">
          <Link href="/products" className="text-sm text-brand hover:underline">← Continue shopping</Link>
        </div>
      </div>
    </main>
  );
}
