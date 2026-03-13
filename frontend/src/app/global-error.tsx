'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global error:', error);
  }, [error]);

  return (
    <html>
      <body>
        <main className="min-h-screen bg-cream flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <p className="text-5xl mb-6">😕</p>
            <h1 className="font-serif text-2xl text-charcoal mb-3">Something went wrong</h1>
            <p className="text-warm-gray mb-8 text-sm leading-relaxed">
              An unexpected error occurred. We've logged it and will look into it.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={reset} className="btn-primary px-6 py-3">
                Try again
              </button>
              <Link href="/" className="btn-secondary px-6 py-3">
                Go home
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
