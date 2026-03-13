import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="font-serif text-8xl text-warm-border mb-6">404</p>
        <h1 className="font-serif text-2xl text-charcoal mb-3">Page not found</h1>
        <p className="text-warm-gray mb-8 text-sm leading-relaxed">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/products" className="btn-primary px-6 py-3">
            Browse products
          </Link>
          <Link href="/" className="btn-secondary px-6 py-3">
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
