'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { getProducts } from '@/lib/api';
import { Product } from '@/lib/types';

const CATEGORIES = ['All', 'crockery', 'dinner-sets', 'mugs', 'bowls', 'serving', 'decor'];

function ProductsContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || '');

  useEffect(() => {
    setLoading(true);
    const params: any = {};
    if (category) params.category = category;
    if (search) params.search = search;
    getProducts(params)
      .then(({ data }) => setProducts(data))
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCategory(c === 'All' ? '' : c)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              (c === 'All' && !category) || c === category
                ? 'bg-charcoal text-cream'
                : 'bg-white border border-warm-border text-warm-gray hover:border-charcoal hover:text-charcoal'
            }`}>
            {c.charAt(0).toUpperCase() + c.slice(1).replace('-', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-warm-bg rounded-2xl aspect-square animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-warm-gray text-lg">No products found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState('');

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <h1 className="font-serif text-3xl text-charcoal">All Products</h1>
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            className="input-field md:w-64"
          />
        </div>
        <Suspense>
          <ProductsContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
