'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { loginCustomer, registerCustomer } from '@/lib/api';

export default function AccountPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const { login } = useAuth();
  const router = useRouter();

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fn = mode === 'login' ? loginCustomer : registerCustomer;
      const { data } = await fn(form);
      login(data.access_token, data.customer);
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
      router.push('/account/orders');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link href="/" className="block text-center mb-8">
          <h1 className="font-serif text-3xl text-charcoal">bikriwala</h1>
          <p className="text-sm text-warm-gray mt-1">handcrafted crockery</p>
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-warm-border p-8">
          <div className="flex rounded-lg border border-warm-border p-1 mb-6">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                  mode === m ? 'bg-charcoal text-cream' : 'text-warm-gray hover:text-charcoal'
                }`}
              >
                {m === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">Full name</label>
                <input
                  required value={form.name} onChange={set('name')}
                  placeholder="Rahul Sharma"
                  className="input-field"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">Email</label>
              <input
                type="email" required value={form.email} onChange={set('email')}
                placeholder="you@email.com"
                className="input-field"
              />
            </div>
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">Phone (optional)</label>
                <input
                  value={form.phone} onChange={set('phone')}
                  placeholder="+91 9876543210"
                  className="input-field"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">Password</label>
              <input
                type="password" required value={form.password} onChange={set('password')}
                placeholder="••••••••"
                className="input-field"
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="btn-primary w-full py-3 mt-2"
            >
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
