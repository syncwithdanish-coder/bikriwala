export default function Loading() {
  return (
    <main className="min-h-screen bg-cream flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="loading-spinner" />
        <p className="text-sm text-warm-gray animate-pulse">Loading…</p>
      </div>
    </main>
  );
}
