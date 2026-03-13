'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { adminLogin } from '@/lib/api';
import { getAnalytics } from '@/lib/api';
import { Analytics } from '@/lib/types';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('bw_admin_token');
    if (token) { setAuthed(true); loadAnalytics(); }
  }, []);

  const loadAnalytics = async () => {
    try { const { data } = await getAnalytics(); setAnalytics(data); } catch {}
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await adminLogin({ email, password });
      localStorage.setItem('bw_admin_token', data.access_token);
      setAuthed(true);
      loadAnalytics();
      toast.success('Welcome back!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Login failed');
    } finally { setLoading(false); }
  };

  const logout = () => {
    localStorage.removeItem('bw_admin_token');
    setAuthed(false);
    setAnalytics(null);
  };

  if (!authed) return (
    <main className="min-h-screen bg-charcoal flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="font-serif text-3xl text-cream text-center mb-8">bikriwala admin</h1>
        <form onSubmit={handleLogin} className="bg-white rounded-2xl p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="admin@bikriwala.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="text-center mt-4 text-sm text-warm-gray">
          First time? <Link href="/admin/setup" className="text-cream hover:underline">Set up admin</Link>
        </p>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen bg-warm-bg">
      {/* Sidebar + Layout */}
      <div className="flex h-screen">
        <aside className="w-56 bg-charcoal flex flex-col flex-shrink-0">
          <div className="p-6 border-b border-white/10">
            <h1 className="font-serif text-xl text-cream">bikriwala</h1>
            <p className="text-xs text-warm-gray mt-0.5">Admin Panel</p>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {[
              { href: '/admin', label: 'Dashboard' },
              { href: '/admin/products', label: 'Products' },
              { href: '/admin/orders', label: 'Orders' },
              { href: '/admin/coupons', label: 'Coupons' },
            ].map((item) => (
              <Link key={item.href} href={item.href}
                className="block px-3 py-2.5 rounded-lg text-sm text-warm-gray hover:bg-white/10 hover:text-cream transition-colors">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="p-4">
            <Link href="/" className="block text-xs text-warm-gray hover:text-cream mb-2">← View store</Link>
            <button onClick={logout} className="text-xs text-warm-gray hover:text-cream">Sign out</button>
          </div>
        </aside>

        <div className="flex-1 overflow-auto p-8">
          <h2 className="font-serif text-2xl text-charcoal mb-6">Dashboard</h2>

          {analytics && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {[
                  { label: 'Total Revenue', value: `₹${analytics.total_revenue.toLocaleString('en-IN')}`, color: 'text-brand' },
                  { label: 'Total Orders', value: analytics.total_orders, color: 'text-charcoal' },
                  { label: 'Customers', value: analytics.total_customers, color: 'text-charcoal' },
                  { label: 'Products', value: analytics.total_products, color: 'text-charcoal' },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white rounded-xl border border-warm-border p-5">
                    <p className="text-xs text-warm-gray mb-1">{stat.label}</p>
                    <p className={`text-2xl font-semibold ${stat.color}`}>{stat.value}</p>
                  </div>
                ))}
              </div>

              {analytics.low_stock_count > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-center gap-3">
                  <span>⚠️</span>
                  <p className="text-sm text-amber-800">
                    <strong>{analytics.low_stock_count} products</strong> have low stock (≤5 units).
                    <Link href="/admin/products" className="ml-1 underline">Review →</Link>
                  </p>
                </div>
              )}

              <div className="bg-white rounded-xl border border-warm-border overflow-hidden">
                <div className="p-5 border-b border-warm-border flex justify-between items-center">
                  <h3 className="font-medium text-charcoal">Recent orders</h3>
                  <Link href="/admin/orders" className="text-sm text-brand hover:underline">View all</Link>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-warm-bg">
                    <tr>{['Order', 'Customer', 'Total', 'Status', ''].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-medium text-warm-gray">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-warm-border">
                    {analytics.recent_orders.map((order) => (
                      <tr key={order.order_number} className="hover:bg-warm-bg/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs">#{order.order_number}</td>
                        <td className="px-4 py-3">{order.customer_name}</td>
                        <td className="px-4 py-3 font-medium">₹{order.total.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs ${
                            order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                            order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                            order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-amber-100 text-amber-800'
                          }`}>{order.status}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/orders`} className="text-brand hover:underline text-xs">Manage</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
