'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { adminRegister } from '@/lib/api';

export default function AdminSetupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await adminRegister(form);
      localStorage.setItem('bw_admin_token', data.access_token);
      toast.success('Admin account created!');
      router.push('/admin');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Setup failed');
    } finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen bg-charcoal flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="font-serif text-3xl text-cream text-center mb-2">First-time setup</h1>
        <p className="text-warm-gray text-sm text-center mb-8">Create your admin account. This page is disabled after first use.</p>
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-8 space-y-4">
          <div>
            <label className="label">Admin email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="input-field" placeholder="admin@bikriwala.com" />
          </div>
          <div>
            <label className="label">Password</label>
            <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className="input-field" placeholder="Min. 8 characters" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">{loading ? 'Creating…' : 'Create admin account'}</button>
        </form>
        <p className="text-center mt-4 text-sm text-warm-gray">
          Already set up? <Link href="/admin" className="text-cream hover:underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
