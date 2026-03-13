'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useCart } from '@/store/cart';
import { useAuth } from '@/context/AuthContext';
import { checkout, verifyPayment, applyCoupon } from '@/lib/api';
import { loadRazorpayScript, openRazorpay } from '@/lib/razorpay';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, shippingCharge, total, couponCode, couponDiscount, applyCoupon: setCartCoupon, clearCoupon, clearCart } = useCart();
  const { customer } = useAuth();

  const [form, setForm] = useState({
    customer_name: customer?.name || '',
    customer_email: customer?.email || '',
    customer_phone: customer?.phone || '',
    address_line1: '', address_line2: '', city: '', state: '', postal_code: '',
  });
  const [couponInput, setCouponInput] = useState(couponCode);
  const [couponLoading, setCouponLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const { data } = await applyCoupon({ code: couponInput.trim(), subtotal });
      if (data.valid) {
        setCartCoupon(couponInput.trim().toUpperCase(), data.discount);
        toast.success(data.message);
      } else {
        toast.error(data.message);
        clearCoupon();
      }
    } catch { toast.error('Failed to apply coupon'); }
    finally { setCouponLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) { toast.error('Your cart is empty'); return; }
    setLoading(true);
    try {
      await loadRazorpayScript();
      const { data: rzData } = await checkout({
        ...form,
        items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        coupon_code: couponCode || undefined,
      });

      openRazorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
        amount: rzData.amount,
        currency: rzData.currency,
        name: 'Bikriwala',
        description: `Order #${rzData.order_number}`,
        order_id: rzData.razorpay_order_id,
        prefill: { name: form.customer_name, email: form.customer_email, contact: form.customer_phone },
        theme: { color: '#854F0B' },
        handler: async (response: any) => {
          try {
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              order_id: rzData.order_id,
            });
            clearCart();
            router.push(`/order-confirmation/${rzData.order_number}`);
          } catch { toast.error('Payment verification failed. Contact support.'); }
        },
        modal: { ondismiss: () => { setLoading(false); toast('Payment cancelled'); } },
      });
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Checkout failed. Please try again.');
      setLoading(false);
    }
  };

  if (items.length === 0) return (
    <main className="min-h-screen bg-cream flex items-center justify-center">
      <div className="text-center">
        <p className="text-warm-gray text-lg mb-4">Your cart is empty</p>
        <Link href="/products" className="btn-primary px-6 py-3">Shop now</Link>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <Link href="/" className="block text-center mb-8">
          <h1 className="font-serif text-2xl text-charcoal">bikriwala</h1>
        </Link>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-2 gap-8">
          {/* Left — contact + address */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-warm-border p-6">
              <h2 className="font-medium text-charcoal mb-4">Contact information</h2>
              <div className="space-y-4">
                <div>
                  <label className="label">Full name</label>
                  <input required className="input-field" value={form.customer_name} onChange={set('customer_name')} placeholder="Rahul Sharma" />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input required type="email" className="input-field" value={form.customer_email} onChange={set('customer_email')} placeholder="rahul@email.com" />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input required className="input-field" value={form.customer_phone} onChange={set('customer_phone')} placeholder="+91 9876543210" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-warm-border p-6">
              <h2 className="font-medium text-charcoal mb-4">Shipping address</h2>
              <div className="space-y-4">
                <div>
                  <label className="label">Address line 1</label>
                  <input required className="input-field" value={form.address_line1} onChange={set('address_line1')} placeholder="12, MG Road" />
                </div>
                <div>
                  <label className="label">Address line 2 (optional)</label>
                  <input className="input-field" value={form.address_line2} onChange={set('address_line2')} placeholder="Bandra West" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">City</label>
                    <input required className="input-field" value={form.city} onChange={set('city')} placeholder="Mumbai" />
                  </div>
                  <div>
                    <label className="label">State</label>
                    <input required className="input-field" value={form.state} onChange={set('state')} placeholder="Maharashtra" />
                  </div>
                </div>
                <div>
                  <label className="label">PIN code</label>
                  <input required className="input-field" value={form.postal_code} onChange={set('postal_code')} placeholder="400050" maxLength={6} />
                </div>
              </div>
            </div>
          </div>

          {/* Right — order summary */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-warm-border p-6">
              <h2 className="font-medium text-charcoal mb-4">Order summary</h2>
              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span className="text-charcoal">{item.product.name} <span className="text-warm-gray">×{item.quantity}</span></span>
                    <span className="font-medium">₹{(item.product.price * item.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="border-t border-warm-border pt-4 mb-4">
                <label className="label">Coupon code</label>
                <div className="flex gap-2">
                  <input
                    className="input-field flex-1"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="INSTA10"
                  />
                  <button type="button" onClick={handleApplyCoupon} disabled={couponLoading}
                    className="btn-secondary px-4 py-2 text-sm whitespace-nowrap">
                    {couponLoading ? '…' : 'Apply'}
                  </button>
                </div>
                {couponCode && (
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="text-green-700 font-medium">✓ {couponCode} applied — saving ₹{couponDiscount.toLocaleString('en-IN')}</span>
                    <button type="button" onClick={() => { clearCoupon(); setCouponInput(''); }} className="text-warm-gray hover:text-red-500">Remove</button>
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="border-t border-warm-border pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-warm-gray">
                  <span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>Discount</span><span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-warm-gray">
                  <span>Shipping</span>
                  <span>{shippingCharge === 0 ? <span className="text-green-700">Free 🎉</span> : `₹${shippingCharge}`}</span>
                </div>
                {shippingCharge > 0 && (
                  <p className="text-xs text-warm-gray">Add ₹{(999 - subtotal).toFixed(0)} more for free shipping</p>
                )}
                <div className="flex justify-between font-semibold text-charcoal text-base pt-2 border-t border-warm-border">
                  <span>Total</span><span>₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-4 text-base">
              {loading ? 'Preparing payment…' : `Pay ₹${total.toLocaleString('en-IN')} →`}
            </button>

            <p className="text-xs text-center text-warm-gray">
              Secured by Razorpay · UPI · Cards · Netbanking · Wallets
            </p>

            {!customer && (
              <p className="text-xs text-center text-warm-gray">
                <Link href="/account" className="text-brand hover:underline">Sign in</Link> to track this order later
              </p>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
