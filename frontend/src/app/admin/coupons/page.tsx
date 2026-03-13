'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getCoupons, createCoupon, deleteCoupon } from '@/lib/api';
import { Coupon } from '@/lib/types';

const empty = { code: '', description: '', coupon_type: 'percentage', value: '', min_order_value: '0', max_discount: '', usage_limit: '', is_active: true, expires_at: '' };

export default function AdminCouponsPage() {
  const router = useRouter();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<any>(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('bw_admin_token')) { router.push('/admin'); return; }
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try { const { data } = await getCoupons(); setCoupons(data); }
    catch { toast.error('Failed to load coupons'); }
    finally { setLoading(false); }
  };

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f: any) => ({ ...f, [k]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: any = {
      ...form,
      code: form.code.toUpperCase(),
      value: parseFloat(form.value),
      min_order_value: parseFloat(form.min_order_value) || 0,
      max_discount: form.max_discount ? parseFloat(form.max_discount) : null,
      usage_limit: form.usage_limit ? parseInt(form.usage_limit) : null,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
    };
    try {
      await createCoupon(payload);
      toast.success('Coupon created!');
      setShowForm(false);
      setForm(empty);
      loadCoupons();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create coupon');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number, code: string) => {
    if (!confirm(`Delete coupon ${code}?`)) return;
    try { await deleteCoupon(id); toast.success('Coupon deleted'); loadCoupons(); }
    catch { toast.error('Failed to delete coupon'); }
  };

  const isExpired = (c: Coupon) => c.expires_at && new Date(c.expires_at) < new Date();
  const isLimitReached = (c: Coupon) => c.usage_limit != null && c.used_count >= c.usage_limit;

  return (
    <main className="min-h-screen bg-warm-bg">
      <div className="flex h-screen">
        <aside className="w-56 bg-charcoal flex flex-col flex-shrink-0">
          <div className="p-6 border-b border-white/10">
            <Link href="/admin" className="font-serif text-xl text-cream">bikriwala</Link>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {[{ href: '/admin', label: 'Dashboard' }, { href: '/admin/products', label: 'Products' }, { href: '/admin/orders', label: 'Orders' }, { href: '/admin/coupons', label: 'Coupons' }].map((item) => (
              <Link key={item.href} href={item.href} className={`block px-3 py-2.5 rounded-lg text-sm transition-colors ${item.href === '/admin/coupons' ? 'bg-white/10 text-cream' : 'text-warm-gray hover:bg-white/10 hover:text-cream'}`}>{item.label}</Link>
            ))}
          </nav>
          <div className="p-4"><Link href="/" className="block text-xs text-warm-gray hover:text-cream">← View store</Link></div>
        </aside>

        <div className="flex-1 overflow-auto p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-serif text-2xl text-charcoal">Coupons</h2>
            <button onClick={() => setShowForm(true)} className="btn-primary px-4 py-2 text-sm">+ New coupon</button>
          </div>

          {loading ? <div className="loading-spinner mx-auto" /> : (
            <div className="bg-white rounded-xl border border-warm-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-warm-bg">
                  <tr>{['Code', 'Discount', 'Min order', 'Usage', 'Expires', 'Status', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-warm-gray">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-warm-border">
                  {coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-warm-bg/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-medium text-charcoal">{c.code}</td>
                      <td className="px-4 py-3 text-brand font-medium">
                        {c.coupon_type === 'percentage' ? `${c.value}%` : `₹${c.value}`}
                        {c.max_discount && <span className="text-xs text-warm-gray ml-1">(max ₹{c.max_discount})</span>}
                      </td>
                      <td className="px-4 py-3 text-warm-gray">₹{c.min_order_value}</td>
                      <td className="px-4 py-3 text-warm-gray">
                        {c.used_count}{c.usage_limit ? `/${c.usage_limit}` : ' used'}
                      </td>
                      <td className="px-4 py-3 text-xs text-warm-gray">
                        {c.expires_at ? new Date(c.expires_at).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {!c.is_active ? <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">Disabled</span>
                          : isExpired(c) ? <span className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700">Expired</span>
                          : isLimitReached(c) ? <span className="px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-700">Limit reached</span>
                          : <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-800">Active</span>}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => handleDelete(c.id, c.code)} className="text-red-500 hover:underline text-xs">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {coupons.length === 0 && <div className="text-center py-12 text-warm-gray">No coupons yet. Create your first one!</div>}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-xl text-charcoal">New coupon</h3>
              <button onClick={() => setShowForm(false)} className="text-warm-gray hover:text-charcoal">✕</button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Coupon code</label>
                  <input required className="input-field uppercase" value={form.code} onChange={set('code')} placeholder="INSTA10" />
                </div>
                <div>
                  <label className="label">Type</label>
                  <select className="input-field" value={form.coupon_type} onChange={set('coupon_type')}>
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="label">{form.coupon_type === 'percentage' ? 'Discount %' : 'Discount ₹'}</label>
                  <input required type="number" min="0" max={form.coupon_type === 'percentage' ? 100 : undefined} step="0.01" className="input-field" value={form.value} onChange={set('value')} placeholder={form.coupon_type === 'percentage' ? '10' : '100'} />
                </div>
                {form.coupon_type === 'percentage' && (
                  <div>
                    <label className="label">Max discount (₹)</label>
                    <input type="number" min="0" className="input-field" value={form.max_discount} onChange={set('max_discount')} placeholder="500" />
                  </div>
                )}
                <div>
                  <label className="label">Min order value (₹)</label>
                  <input type="number" min="0" className="input-field" value={form.min_order_value} onChange={set('min_order_value')} placeholder="499" />
                </div>
                <div>
                  <label className="label">Usage limit</label>
                  <input type="number" min="0" className="input-field" value={form.usage_limit} onChange={set('usage_limit')} placeholder="Unlimited" />
                </div>
                <div className="col-span-2">
                  <label className="label">Expires at (optional)</label>
                  <input type="datetime-local" className="input-field" value={form.expires_at} onChange={set('expires_at')} />
                </div>
                <div className="col-span-2">
                  <label className="label">Description (internal note)</label>
                  <input className="input-field" value={form.description} onChange={set('description')} placeholder="Instagram launch promo" />
                </div>
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="btn-primary flex-1 py-3">{saving ? 'Creating…' : 'Create coupon'}</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 py-3">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
