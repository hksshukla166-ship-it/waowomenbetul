import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { Product } from '../shared/types.ts';

export function WishlistPage() {
  const { wishlistIds, navigate } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ products: Product[] }>('/api/wishlist')
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wishlistIds]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 min-h-[70vh]">
      <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#3E2723] mb-10">
        Your Wishlist
      </h1>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => <div key={n} className="aspect-[3/4] bg-[#FAF8F5] animate-pulse" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-[#FAF8F5] border border-[#E9DED2] p-14 text-center space-y-4">
          <Heart className="w-10 h-10 mx-auto text-[#C6A477]" />
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">No saved pieces yet</h2>
          <p className="text-sm text-[#795548]">Tap the heart icon on any style to save it for later.</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-7 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
          >
            Explore Collection
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
