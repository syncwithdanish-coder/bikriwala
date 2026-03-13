import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-charcoal text-warm-gray mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-4 gap-8">
        <div>
          <h3 className="font-serif text-xl text-cream mb-3">bikriwala</h3>
          <p className="text-sm leading-relaxed">Handcrafted porcelain and china clay crockery for modern Indian homes.</p>
        </div>
        <div>
          <h4 className="text-sm font-medium text-cream mb-3">Shop</h4>
          <ul className="space-y-2 text-sm">
            {[{ href: '/products', label: 'All Products' }, { href: '/products?category=dinner-sets', label: 'Dinner Sets' }, { href: '/products?category=mugs', label: 'Mugs' }].map((item) => (
              <li key={item.href}><Link href={item.href} className="hover:text-cream transition-colors">{item.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-medium text-cream mb-3">Help</h4>
          <ul className="space-y-2 text-sm">
            {[{ href: '/track', label: 'Track Order' }, { href: '/account', label: 'My Account' }, { href: '/account/orders', label: 'My Orders' }].map((item) => (
              <li key={item.href}><Link href={item.href} className="hover:text-cream transition-colors">{item.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-medium text-cream mb-3">Contact</h4>
          <p className="text-sm">hello@bikriwala.com</p>
          <p className="text-sm mt-1">Instagram: @bikriwala_official</p>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs">
        © {new Date().getFullYear()} Bikriwala. All rights reserved.
      </div>
    </footer>
  );
}
