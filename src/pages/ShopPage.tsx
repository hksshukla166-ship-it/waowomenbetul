import { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ALL_SIZES, type Product } from '../shared/types.ts';

interface ShopPageProps {
  initialCategory?: string;
}

export function ShopPage({ initialCategory }: ShopPageProps) {
  const { categories, route, navigate } = useStore();
  const queryParams = useMemo(() => new URLSearchParams(route.split('?')[1] || ''), [route]);

  const [category, setCategory] = useState(initialCategory || queryParams.get('category') || 'all');
  const [search, setSearch] = useState(queryParams.get('search') || '');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [maxPrice, setMaxPrice] = useState(15000);
  const [sort, setSort] = useState(queryParams.get('sort') || 'newest');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setCategory(initialCategory || queryParams.get('category') || 'all');
    if (queryParams.get('search') !== null) setSearch(queryParams.get('search') || '');
    if (queryParams.get('sort')) setSort(queryParams.get('sort') || 'newest');
  }, [initialCategory, queryParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    if (size) params.set('size', size);
    if (color) params.set('color', color);
    if (maxPrice < 15000) params.set('maxPrice', String(maxPrice));
    if (sort) params.set('sort', sort);

    apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, search, size, color, maxPrice, sort]);

  const activeCategoryObj = categories.find((c) => c.slug === category);

  const clearFilters = () => {
    setCategory('all');
    setSearch('');
    setSize('');
    setColor('');
    setMaxPrice(15000);
    setSort('newest');
    navigate('/shop');
  };

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#3E2723] mb-3">
          Categories
        </h3>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`text-left text-sm py-1.5 transition-colors ${
              category === 'all' ? 'font-extrabold text-[#3E2723]' : 'font-medium text-[#795548] hover:text-[#3E2723]'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`text-left text-sm py-1.5 flex items-center justify-between transition-colors ${
                category === cat.slug
                  ? 'font-extrabold text-[#3E2723]'
                  : 'font-medium text-[#795548] hover:text-[#3E2723]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs tabular-nums">{cat.productCount ?? ''}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-[#E9DED2]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#3E2723]">
            Max Price
          </h3>
          <span className="text-xs font-extrabold text-[#3E2723] tabular-nums">
            ₹{maxPrice.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          type="range"
          min={1000}
          max={15000}
          step={500}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#3E2723]"
        />
      </div>

      <div className="pt-6 border-t border-[#E9DED2]">
        <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#3E2723] mb-3">
          Size
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {ALL_SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(size === s ? '' : s)}
              className={`py-2 text-xs font-bold uppercase border transition-colors ${
                size === s
                  ? 'bg-[#3E2723] text-white border-[#3E2723]'
                  : 'bg-white text-[#4A3028] border-[#E9DED2] hover:border-[#3E2723]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-[#E9DED2]">
        <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#3E2723] mb-3">
          Color Family
        </h3>
        <div className="flex flex-wrap gap-2">
          {['Ivory', 'Beige', 'Brown', 'Espresso', 'Gold'].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setColor(color === col ? '' : col)}
              className={`px-3 py-1.5 text-[11px] font-bold uppercase border transition-colors ${
                color === col
                  ? 'bg-[#3E2723] text-white border-[#3E2723]'
                  : 'bg-[#FAF8F5] text-[#4A3028] border-[#E9DED2] hover:border-[#3E2723]'
              }`}
            >
              {col}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full py-2.5 border border-[#3E2723] text-xs font-bold uppercase tracking-[0.14em] text-[#3E2723] hover:bg-[#FAF8F5]"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="bg-[#FAF8F5] border-b border-[#E9DED2] py-12 lg:py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548] mb-2">
            WAO WOMAN BETUL Collection
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#3E2723]">
            {activeCategoryObj ? activeCategoryObj.name : search ? `Results for “${search}”` : 'Shop All Styles'}
          </h1>
          <p className="mt-3 text-sm font-medium text-[#4A3028] max-w-2xl">
            {activeCategoryObj?.description ||
              'Explore kurtis, sarees, co-ord sets, dresses, western wear, tops, and ethnic ensembles.'}
          </p>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E9DED2]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 border border-[#3E2723] text-xs font-bold uppercase tracking-[0.12em] text-[#3E2723]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search styles..."
              className="border border-[#E9DED2] px-3.5 py-2 text-sm font-medium focus:outline-none focus:border-[#3E2723] w-48 sm:w-64"
            />
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#795548] tabular-nums hidden sm:inline">
              {products.length} Styles
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort-select" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#795548]">
              Sort
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="border border-[#E9DED2] bg-white px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] text-[#3E2723] focus:outline-none focus:border-[#3E2723]"
            >
              <option value="newest">Newest</option>
              <option value="popular">Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-10">
          <aside className="hidden lg:block">{filterPanel}</aside>

          <div>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="aspect-[3/4] bg-[#FAF8F5] animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="bg-[#FAF8F5] border border-[#E9DED2] p-12 text-center">
                <h2 className="font-display font-bold text-2xl text-[#3E2723] mb-2">
                  No matching styles found
                </h2>
                <p className="text-sm text-[#795548] mb-6">
                  Try clearing one or more filters to browse the full boutique collection.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-7 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter slide-over */}
      {filtersOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div className="absolute inset-0 bg-[#29231F]/60" onClick={() => setFiltersOpen(false)} />
          <aside className="relative w-[min(86vw,340px)] h-full bg-white p-6 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E9DED2]">
              <h2 className="font-display font-bold text-xl text-[#3E2723]">Filter Styles</h2>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="mt-6 w-full py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
            >
              Show {products.length} Styles
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
