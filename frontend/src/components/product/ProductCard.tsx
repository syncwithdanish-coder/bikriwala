'use client';
import Link from 'next/link';
import { Product } from '@/lib/types';
import { useCart } from '@/store/cart';
import toast from 'react-hot-toast';

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const discount = product.compare_price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;

  return (
    <div className="group bg-white rounded-2xl border border-warm-border overflow-hidden hover:shadow-md transition-all duration-200">
      <Link href={`/products/${product.slug}`}>
        <div className="relative aspect-square bg-warm-bg overflow-hidden">
          {product.images[0] ? (
            <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl">🫖</div>
          )}
          {discount > 0 && (
            <span className="absolute top-3 left-3 bg-brand text-cream text-xs font-medium px-2 py-1 rounded-lg">{discount}% off</span>
          )}
          {product.stock <= 5 && product.stock > 0 && (
            <span className="absolute top-3 right-3 bg-orange-100 text-orange-700 text-xs font-medium px-2 py-1 rounded-lg">Only {product.stock} left</span>
          )}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
              <span className="bg-white text-warm-gray text-xs font-medium px-3 py-1.5 rounded-full border border-warm-border">Out of stock</span>
            </div>
          )}
        </div>
      </Link>
      <div className="p-4">
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-medium text-charcoal text-sm leading-snug hover:text-brand transition-colors line-clamp-2 mb-2">{product.name}</h3>
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-charcoal">₹{product.price.toLocaleString('en-IN')}</span>
            {product.compare_price && (
              <span className="text-xs text-warm-gray line-through">₹{product.compare_price.toLocaleString('en-IN')}</span>
            )}
          </div>
          <button
            onClick={() => { addItem(product); toast.success('Added to cart'); }}
            disabled={product.stock === 0}
            className="text-xs btn-primary px-3 py-1.5 disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
