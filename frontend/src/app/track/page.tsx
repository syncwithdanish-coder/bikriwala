'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function TrackPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const router = useRouter();

  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <Link href="/" className="block mb-8">
          <h1 className="font-serif text-3xl text-charcoal">bikriwala</h1>
        </Link>
        <div className="bg-white rounded-2xl border border-warm-border p-8">
          <h2 className="font-serif text-xl text-charcoal mb-2">Track your order</h2>
          <p className="text-sm text-warm-gray mb-6">Enter your order number to see status and updates</p>
          <div className="flex gap-2">
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="BW-XXXXXX"
              className="input-field flex-1"
            />
            <button
              onClick={() => orderNumber && router.push(`/track/${orderNumber}`)}
              className="btn-primary px-4 py-2"
            >
              Track
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
