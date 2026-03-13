'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getOrder } from '@/lib/api';
import { Order } from '@/lib/types';

export default function OrderConfirmationPage({ params }: { params: { orderNumber: string } }) {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    getOrder(params.orderNumber).then(({ data }) => setOrder(data)).catch(() => {});
  }, [params.orderNumber]);

  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="text-6xl mb-6">🎉</div>
        <h1 className="font-serif text-3xl text-charcoal mb-2">Order confirmed!</h1>
        <p className="text-warm-gray mb-6">Thank you for your purchase. You'll receive a WhatsApp and email confirmation shortly.</p>

        {order && (
          <div className="bg-white rounded-2xl border border-warm-border p-6 mb-6 text-left">
            <div className="flex justify-between items-center mb-4">
              <p className="font-medium text-charcoal">#{order.order_number}</p>
              <p className="font-semibold text-charcoal">₹{order.total.toLocaleString('en-IN')}</p>
            </div>
            <div className="space-y-2 text-sm text-warm-gray">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>{item.product_name} ×{item.quantity}</span>
                  <span>₹{item.subtotal.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <Link href={`/track/${params.orderNumber}`} className="btn-primary py-3">Track your order →</Link>
          <Link href="/products" className="btn-secondary py-3">Continue shopping</Link>
        </div>
      </div>
    </main>
  );
}
