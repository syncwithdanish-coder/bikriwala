'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getProducts, createProduct, updateProduct, deleteProduct } from '@/lib/api';
import { Product } from '@/lib/types';

const empty = { name: '', slug: '', description: '', price: '', compare_price: '', category: 'crockery', stock: '', is_active: true, is_featured: false, images: '', tags: '' };

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<any>(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('bw_admin_token')) { router.push('/admin'); return; }
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const { data } = await getProducts({ limit: 100 });
      setProducts(data);
    } catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ ...p, images: p.images.join(', '), tags: p.tags.join(', '), price: String(p.price), compare_price: p.compare_price ? String(p.compare_price) : '', stock: String(p.stock) });
    setShowForm(true);
  };

  const openNew = () => { setEditing(null); setForm(empty); setShowForm(true); };

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const val = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f: any) => ({ ...f, [k]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      price: parseFloat(form.price),
      compare_price: form.compare_price ? parseFloat(form.compare_price) : null,
      stock: parseInt(form.stock),
      images: form.images.split(',').map((s: string) => s.trim()).filter(Boolean),
      tags: form.tags.split(',').map((s: string) => s.trim()).filter(Boolean),
    };
    try {
      if (editing) {
        await updateProduct(editing.id, payload);
        toast.success('Product updated');
      } else {
        await createProduct(payload);
        toast.success('Product created');
      }
      setShowForm(false);
      loadProducts();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save product');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Archive "${name}"?`)) return;
    try { await deleteProduct(id); toast.success('Product archived'); loadProducts(); }
    catch { toast.error('Failed to archive product'); }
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
              <Link key={item.href} href={item.href} className={`block px-3 py-2.5 rounded-lg text-sm transition-colors ${item.href === '/admin/products' ? 'bg-white/10 text-cream' : 'text-warm-gray hover:bg-white/10 hover:text-cream'}`}>{item.label}</Link>
            ))}
          </nav>
          <div className="p-4"><Link href="/" className="block text-xs text-warm-gray hover:text-cream">← View store</Link></div>
        </aside>

        <div className="flex-1 overflow-auto p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-serif text-2xl text-charcoal">Products</h2>
            <button onClick={openNew} className="btn-primary px-4 py-2 text-sm">+ Add product</button>
          </div>

          {loading ? <div className="loading-spinner mx-auto" /> : (
            <div className="bg-white rounded-xl border border-warm-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-warm-bg">
                  <tr>{['Name', 'Category', 'Price', 'Stock', 'Status', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-warm-gray">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-warm-border">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-warm-bg/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-charcoal">{p.name}</p>
                        <p className="text-xs text-warm-gray">{p.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-warm-gray capitalize">{p.category}</td>
                      <td className="px-4 py-3 font-medium">₹{p.price.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${p.stock <= 5 ? 'text-red-600' : p.stock <= 15 ? 'text-amber-600' : 'text-green-700'}`}>{p.stock}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${p.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                          {p.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-3">
                          <button onClick={() => openEdit(p)} className="text-brand hover:underline text-xs">Edit</button>
                          <button onClick={() => handleDelete(p.id, p.name)} className="text-red-500 hover:underline text-xs">Archive</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-xl text-charcoal">{editing ? 'Edit product' : 'New product'}</h3>
              <button onClick={() => setShowForm(false)} className="text-warm-gray hover:text-charcoal">✕</button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Product name</label>
                  <input required className="input-field" value={form.name} onChange={set('name')} placeholder="Matte White Dinner Set" />
                </div>
                <div>
                  <label className="label">Slug (URL)</label>
                  <input required className="input-field" value={form.slug} onChange={set('slug')} placeholder="matte-white-dinner-set" disabled={!!editing} />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select className="input-field" value={form.category} onChange={set('category')}>
                    {['crockery', 'dinner-sets', 'mugs', 'bowls', 'serving', 'decor'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Price (₹)</label>
                  <input required type="number" min="0" step="0.01" className="input-field" value={form.price} onChange={set('price')} placeholder="1499" />
                </div>
                <div>
                  <label className="label">Compare price (₹)</label>
                  <input type="number" min="0" step="0.01" className="input-field" value={form.compare_price} onChange={set('compare_price')} placeholder="1999" />
                </div>
                <div>
                  <label className="label">Stock</label>
                  <input required type="number" min="0" className="input-field" value={form.stock} onChange={set('stock')} placeholder="50" />
                </div>
                <div>
                  <label className="label">Weight (grams)</label>
                  <input type="number" min="0" className="input-field" value={form.weight_grams || ''} onChange={set('weight_grams')} placeholder="850" />
                </div>
                <div className="col-span-2">
                  <label className="label">Description</label>
                  <textarea className="input-field min-h-[80px]" value={form.description || ''} onChange={set('description')} placeholder="Describe this product…" />
                </div>
                <div className="col-span-2">
                  <label className="label">Image URLs (comma-separated)</label>
                  <input className="input-field" value={form.images} onChange={set('images')} placeholder="https://cdn.../img1.jpg, https://cdn.../img2.jpg" />
                </div>
                <div className="col-span-2">
                  <label className="label">Tags (comma-separated)</label>
                  <input className="input-field" value={form.tags} onChange={set('tags')} placeholder="porcelain, minimalist, gift" />
                </div>
                <div className="flex items-center gap-6 col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.is_active} onChange={set('is_active')} className="rounded" />
                    <span className="text-sm text-charcoal">Active</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.is_featured} onChange={set('is_featured')} className="rounded" />
                    <span className="text-sm text-charcoal">Featured (show on homepage)</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1 py-3">{saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 py-3">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
