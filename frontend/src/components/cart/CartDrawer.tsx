'use client';
import Link from 'next/link';
import { useCart } from '@/store/cart';

interface Props { open: boolean; onClose: () => void; }

export default function CartDrawer({ open, onClose }: Props) {
  const { items, subtotal, shippingCharge, total, couponDiscount, couponCode, updateQuantity, removeItem } = useCart();
  const FREE_SHIPPING = 999;
  const progress = Math.min((subtotal / FREE_SHIPPING) * 100, 100);

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />}
      <aside className={`fixed right-0 top-0 h-full w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex items-center justify-between p-5 border-b border-warm-border">
          <h2 className="font-serif text-lg text-charcoal">Your cart</h2>
          <button onClick={onClose} className="text-warm-gray hover:text-charcoal transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Free shipping bar */}
        {subtotal < FREE_SHIPPING && items.length > 0 && (
          <div className="px-5 py-3 bg-warm-bg border-b border-warm-border">
            <p className="text-xs text-warm-gray mb-1.5">
              Add <strong>₹{(FREE_SHIPPING - subtotal).toFixed(0)}</strong> more for free shipping
            </p>
            <div className="h-1.5 bg-warm-border rounded-full overflow-hidden">
              <div className="h-full bg-brand rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        {subtotal >= FREE_SHIPPING && items.length > 0 && (
          <div className="px-5 py-3 bg-green-50 border-b border-green-100">
            <p className="text-xs text-green-700 font-medium">🎉 You qualify for free shipping!</p>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-auto p-5">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-warm-gray mb-4">Your cart is empty</p>
              <button onClick={onClose} className="btn-primary px-6 py-2.5 text-sm">Browse products</button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.product.id} className="flex gap-3">
                  <div className="w-16 h-16 bg-warm-bg rounded-xl flex-shrink-0 overflow-hidden">
                    {item.product.images[0] ? (
                      <img src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">🫖</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-charcoal truncate">{item.product.name}</p>
                    <p className="text-sm text-warm-gray">₹{item.product.price.toLocaleString('en-IN')}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex items-center border border-warm-border rounded-lg overflow-hidden">
                        <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="px-2.5 py-1 text-warm-gray hover:bg-warm-bg transition-colors text-sm">−</button>
                        <span className="px-2.5 py-1 text-sm font-medium text-charcoal border-x border-warm-border">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} disabled={item.quantity >= item.product.stock} className="px-2.5 py-1 text-warm-gray hover:bg-warm-bg transition-colors text-sm disabled:opacity-40">+</button>
                      </div>
                      <button onClick={() => removeItem(item.product.id)} className="text-xs text-warm-gray hover:text-red-500 transition-colors">Remove</button>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-charcoal">₹{(item.product.price * item.quantity).toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-warm-border space-y-3">
            {couponCode && (
              <div className="flex justify-between text-xs text-green-700">
                <span>Coupon {couponCode}</span>
                <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-warm-gray">
              <span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-charcoal">
              <span>Total</span><span>₹{total.toLocaleString('en-IN')}</span>
            </div>
            <Link href="/checkout" onClick={onClose} className="btn-primary w-full py-3 text-center block text-sm">
              Checkout →
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
