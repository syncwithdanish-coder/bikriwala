'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/store/cart';
import { useAuth } from '@/context/AuthContext';
import CartDrawer from '@/components/cart/CartDrawer';

export default function Navbar() {
  const { itemCount } = useCart();
  const { customer, logout } = useAuth();
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <nav className="sticky top-0 z-40 bg-cream/95 backdrop-blur-sm border-b border-warm-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-serif text-xl text-charcoal">bikriwala</Link>

          <div className="hidden md:flex items-center gap-8 text-sm text-warm-gray">
            <Link href="/products" className="hover:text-charcoal transition-colors">Shop</Link>
            <Link href="/products?category=dinner-sets" className="hover:text-charcoal transition-colors">Dinner Sets</Link>
            <Link href="/products?category=mugs" className="hover:text-charcoal transition-colors">Mugs</Link>
            <Link href="/track" className="hover:text-charcoal transition-colors">Track Order</Link>
          </div>

          <div className="flex items-center gap-3">
            {customer ? (
              <div className="relative group hidden md:block">
                <button className="text-sm text-warm-gray hover:text-charcoal transition-colors">
                  {customer.name.split(' ')[0]} ▾
                </button>
                <div className="absolute right-0 top-full mt-2 bg-white border border-warm-border rounded-xl shadow-lg py-2 w-40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                  <Link href="/account/orders" className="block px-4 py-2 text-sm text-charcoal hover:bg-warm-bg">My orders</Link>
                  <button onClick={logout} className="block w-full text-left px-4 py-2 text-sm text-warm-gray hover:bg-warm-bg">Sign out</button>
                </div>
              </div>
            ) : (
              <Link href="/account" className="hidden md:block text-sm text-warm-gray hover:text-charcoal transition-colors">Sign in</Link>
            )}
            <button
              onClick={() => setCartOpen(true)}
              className="relative p-2 text-charcoal hover:text-brand transition-colors"
              aria-label="Open cart"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand text-cream text-xs rounded-full flex items-center justify-center font-medium">
                  {itemCount}
                </span>
              )}
            </button>
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 text-charcoal">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5'} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-warm-border px-4 py-4 space-y-3">
            {[{ href: '/products', label: 'Shop' }, { href: '/track', label: 'Track Order' }].map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="block text-sm text-charcoal py-2">{item.label}</Link>
            ))}
            {customer ? (
              <>
                <Link href="/account/orders" onClick={() => setMenuOpen(false)} className="block text-sm text-charcoal py-2">My orders</Link>
                <button onClick={() => { logout(); setMenuOpen(false); }} className="block text-sm text-warm-gray py-2">Sign out</button>
              </>
            ) : (
              <Link href="/account" onClick={() => setMenuOpen(false)} className="block text-sm text-charcoal py-2">Sign in</Link>
            )}
          </div>
        )}
      </nav>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
