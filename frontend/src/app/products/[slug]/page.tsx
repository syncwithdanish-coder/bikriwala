'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { getProduct } from '@/lib/api';
import { useCart } from '@/store/cart';
import { Product } from '@/lib/types';

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    getProduct(params.slug)
      .then(({ data }) => setProduct(data))
      .catch(() => router.push('/products'))
      .finally(() => setLoading(false));
  }, [params.slug]);

  if (loading) return (
    <>
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-20 flex justify-center">
        <div className="loading-spinner" />
      </div>
    </>
  );

  if (!product) return null;

  const discount = product.compare_price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;

  const handleAddToCart = () => {
    addItem(product, qty);
    toast.success(`${product.name} added to cart`);
  };

  const handleBuyNow = () => {
    addItem(product, qty);
    router.push('/checkout');
  };

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <nav className="text-sm text-warm-gray mb-8">
          <Link href="/" className="hover:text-charcoal">Home</Link>
          <span className="mx-2">›</span>
          <Link href="/products" className="hover:text-charcoal">Products</Link>
          <span className="mx-2">›</span>
          <span className="text-charcoal">{product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Images */}
          <div>
            <div className="aspect-square bg-warm-bg rounded-2xl overflow-hidden mb-3">
              {product.images[activeImg] ? (
                <img src={product.images[activeImg]} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-8xl">🫖</div>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2">
                {product.images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImg(i)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${i === activeImg ? 'border-brand' : 'border-transparent'}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <p className="text-sm text-warm-gray uppercase tracking-wide mb-2">{product.category.replace('-', ' ')}</p>
            <h1 className="font-serif text-3xl text-charcoal mb-4">{product.name}</h1>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-2xl font-semibold text-charcoal">₹{product.price.toLocaleString('en-IN')}</span>
              {product.compare_price && (
                <>
                  <span className="text-warm-gray line-through">₹{product.compare_price.toLocaleString('en-IN')}</span>
                  <span className="bg-green-100 text-green-800 text-sm font-medium px-2 py-0.5 rounded-lg">{discount}% off</span>
                </>
              )}
            </div>

            {product.description && (
              <p className="text-warm-gray leading-relaxed mb-6">{product.description}</p>
            )}

            {/* Stock */}
            <div className="mb-6">
              {product.stock === 0 ? (
                <p className="text-red-600 text-sm font-medium">Out of stock</p>
              ) : product.stock <= 5 ? (
                <p className="text-orange-600 text-sm font-medium">Only {product.stock} left in stock</p>
              ) : (
                <p className="text-green-700 text-sm font-medium">In stock</p>
              )}
            </div>

            {/* Qty */}
            {product.stock > 0 && (
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center border border-warm-border rounded-xl overflow-hidden">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-2.5 text-warm-gray hover:bg-warm-bg transition-colors">−</button>
                  <span className="px-4 py-2.5 font-medium text-charcoal border-x border-warm-border min-w-[3rem] text-center">{qty}</span>
                  <button onClick={() => setQty(Math.min(product.stock, qty + 1))} className="px-4 py-2.5 text-warm-gray hover:bg-warm-bg transition-colors">+</button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={handleAddToCart} disabled={product.stock === 0} className="btn-secondary flex-1 py-3.5">Add to cart</button>
              <button onClick={handleBuyNow} disabled={product.stock === 0} className="btn-primary flex-1 py-3.5">Buy now →</button>
            </div>

            <div className="mt-6 pt-6 border-t border-warm-border text-sm text-warm-gray space-y-2">
              <p>🚚 Free shipping on orders above ₹999</p>
              <p>📦 Delivery in 3–6 business days</p>
              <p>🔄 Easy returns within 7 days</p>
            </div>

            {product.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span key={tag} className="px-3 py-1 bg-warm-bg text-warm-gray text-xs rounded-full">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
