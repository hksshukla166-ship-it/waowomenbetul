import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, Ruler, ShieldCheck, Star, Truck, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR, type Product, type Review } from '../shared/types.ts';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { addToCart, toggleWishlist, wishlistIds, navigate, notify } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [pinCode, setPinCode] = useState('');
  const [pinResult, setPinResult] = useState<{
    estimatedDays: string;
    codAvailable: boolean;
    storePickup: boolean;
  } | null>(null);
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImg(0);
    setPinResult(null);
    setPinError('');

    apiRequest<{ product: Product; related: Product[]; reviews: Review[] }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setReviews(res.reviews);
        setSelectedSize(res.product.sizes[1] || res.product.sizes[0] || 'M');
        setSelectedColor(res.product.colors[0]?.name || 'Ivory');
        return apiRequest<{ products: Product[] }>('/api/recently-viewed');
      })
      .then((rv) => {
        if (active && rv) setRecentlyViewed(rv.products);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  // SEO structured product JSON-LD
  useEffect(() => {
    if (!product) return;
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      sku: product.sku,
      description: product.description,
      image: product.images.map((i) => i.url),
      brand: { '@type': 'Brand', name: 'WAO WOMAN BETUL' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.sellingPrice,
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(ld);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [product]);

  const checkPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setPinResult(null);
    try {
      const res = await apiRequest<{
        estimatedDays: string;
        codAvailable: boolean;
        storePickup: boolean;
      }>(`/api/pincode/${encodeURIComponent(pinCode.trim())}`);
      setPinResult(res);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Enter a valid 6-digit PIN code.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-[3/4] bg-[#FAF8F5] animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 bg-[#FAF8F5] w-2/3 animate-pulse" />
          <div className="h-12 bg-[#FAF8F5] w-1/3 animate-pulse" />
          <div className="h-32 bg-[#FAF8F5] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">Style not found</h1>
        <p className="text-sm text-[#795548]">This piece may have been sold out or removed from our catalog.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
        >
          Back to Collection
        </button>
      </div>
    );
  }

  const wishlisted = wishlistIds.includes(product.id);
  const currentImg = product.images[activeImg]?.url || product.images[0]?.url;

  return (
    <div className="bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-14">
        {/* Breadcrumb */}
        <nav className="text-xs font-bold uppercase tracking-[0.12em] text-[#795548] mb-8 flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#3E2723]">
            Home
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => navigate(`/category/${product.categorySlug}`)}
            className="hover:text-[#3E2723]"
          >
            {product.categoryName}
          </button>
          <span>/</span>
          <span className="text-[#3E2723] truncate max-w-[260px]">{product.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4 lg:sticky lg:top-28">
            <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`w-16 sm:w-20 aspect-[3/4] overflow-hidden border-2 shrink-0 transition-colors ${
                    activeImg === i ? 'border-[#3E2723]' : 'border-[#E9DED2] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img.url} alt={img.altText || product.title} className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="flex-1 aspect-[3/4] max-h-[760px] bg-[#FAF8F5] overflow-hidden cursor-zoom-in group"
              aria-label="Zoom product image"
            >
              <SafeImage
                src={currentImg}
                alt={product.title}
                loading="eager"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          </div>

          {/* Contiguous purchase module */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2 border-b border-[#E9DED2] pb-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#795548]">
                {product.categoryName} · SKU {product.sku}
                {product.isDemo ? ' · Demo Item' : ''}
              </p>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723] leading-tight">
                {product.title}
              </h1>
              <div className="flex items-baseline gap-3 pt-2 tabular-nums">
                <span className="text-3xl font-extrabold text-[#3E2723]">{formatINR(product.sellingPrice)}</span>
                {product.mrp > product.sellingPrice && (
                  <>
                    <span className="text-lg font-semibold text-[#795548] line-through">{formatINR(product.mrp)}</span>
                    <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#3E2723]">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs font-semibold text-[#795548]">Inclusive of all taxes.</p>
            </div>

            <p className="text-sm leading-relaxed text-[#4A3028] font-medium">{product.description}</p>

            {/* Color selector */}
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#3E2723]">
                Color: <span className="font-semibold text-[#795548]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`flex items-center gap-2 px-3 py-2 border text-xs font-bold transition-colors ${
                      selectedColor === c.name ? 'border-[#3E2723] bg-[#FAF8F5]' : 'border-[#E9DED2] hover:border-[#795548]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full border border-[#29231F]/20" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#3E2723]">
                  Select Size
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#795548] hover:text-[#3E2723] underline underline-offset-4"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size Guide
                </button>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`py-3 text-xs font-extrabold uppercase border transition-colors ${
                      selectedSize === s
                        ? 'bg-[#3E2723] text-white border-[#3E2723]'
                        : 'bg-white text-[#29231F] border-[#E9DED2] hover:border-[#3E2723]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & availability */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center border border-[#E9DED2]">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#3E2723] disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-11 text-center text-sm font-extrabold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, Math.min(10, q + 1)))}
                  className="w-11 h-11 flex items-center justify-center text-[#3E2723]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#4A3028] tabular-nums">
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            {/* Primary CTAs */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => void addToCart(product.id, selectedSize, selectedColor, quantity, true)}
                  className="flex-1 py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-[#4A3028] transition-colors disabled:opacity-50"
                >
                  Add to Bag
                </button>
                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`w-14 border flex items-center justify-center transition-colors ${
                    wishlisted ? 'border-[#3E2723] bg-[#FAF8F5] text-[#3E2723]' : 'border-[#E9DED2] text-[#3E2723] hover:border-[#3E2723]'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${wishlisted ? 'fill-[#3E2723]' : ''}`} />
                </button>
              </div>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={async () => {
                  await addToCart(product.id, selectedSize, selectedColor, quantity, false);
                  navigate('/checkout');
                }}
                className="w-full py-4 border-2 border-[#3E2723] text-[#3E2723] text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-[#FAF8F5] transition-colors disabled:opacity-50"
              >
                Buy Now
              </button>
            </div>

            {/* PIN code checker */}
            <div className="pt-6 border-t border-[#E9DED2] space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#3E2723]">
                Check Delivery &amp; COD Availability
              </p>
              <form onSubmit={checkPin} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 border border-[#E9DED2] px-4 py-2.5 text-sm font-semibold tabular-nums focus:outline-none focus:border-[#3E2723]"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#4A3028] text-white text-xs font-bold uppercase tracking-[0.14em]"
                >
                  Check
                </button>
              </form>
              {pinError && <p className="text-xs font-semibold text-[#6E2626]">{pinError}</p>}
              {pinResult && (
                <div className="bg-[#FAF8F5] border border-[#E9DED2] p-3.5 text-xs space-y-1 text-[#29231F] font-semibold">
                  <p className="flex items-center gap-2 font-bold text-[#3E2723]">
                    <Check className="w-4 h-4 text-[#795548]" />
                    Delivery available · {pinResult.estimatedDays}
                  </p>
                  <p className="pl-6 text-[#4A3028]">
                    Cash on Delivery available{pinResult.storePickup ? ' · Kothi Bazar store pickup available.' : '.'}
                  </p>
                </div>
              )}
            </div>

            {/* Fabric, shipping & return info */}
            <div className="pt-6 border-t border-[#E9DED2] space-y-3 text-sm text-[#4A3028]">
              {product.fabric && (
                <p>
                  <strong className="text-[#3E2723]">Fabric:</strong> {product.fabric}
                </p>
              )}
              {product.careInstructions && (
                <p>
                  <strong className="text-[#3E2723]">Care:</strong> {product.careInstructions}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-bold text-[#3E2723]">
                <div className="flex items-center gap-2 bg-[#FAF8F5] p-3">
                  <Truck className="w-4 h-4 text-[#795548] shrink-0" />
                  <span>Dispatched from Betul, MP</span>
                </div>
                <div className="flex items-center gap-2 bg-[#FAF8F5] p-3">
                  <ShieldCheck className="w-4 h-4 text-[#795548] shrink-0" />
                  <span>7-day exchange policy</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/returns-policy')}
                className="text-xs font-bold underline underline-offset-4 text-[#795548] hover:text-[#3E2723]"
              >
                Read Shipping &amp; Return Policy
              </button>
            </div>
          </div>
        </div>

        {/* Product Reviews */}
        {reviews.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E9DED2]">
            <h2 className="font-display font-extrabold text-3xl text-[#3E2723] mb-8">Verified Reviews</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((r) => (
                <article key={r.id} className="border border-[#E9DED2] p-6 space-y-3">
                  <div className="flex gap-0.5 text-[#C6A477]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={`w-4 h-4 ${n <= r.rating ? 'fill-[#C6A477]' : 'text-[#E9DED2]'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-[#29231F]">“{r.comment}”</p>
                  <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#3E2723]">{r.author}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E9DED2]">
            <h2 className="font-display font-extrabold text-3xl text-[#3E2723] mb-8">
              You May Also Love
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.filter((p) => p.id !== product.id).length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E9DED2]">
            <h2 className="font-display font-extrabold text-3xl text-[#3E2723] mb-8">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recentlyViewed
                .filter((p) => p.id !== product.id)
                .slice(0, 4)
                .map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
            </div>
          </section>
        )}
      </div>

      {/* Image zoom lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[90] bg-[#29231F]/90 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-6 right-6 p-2 bg-white text-[#3E2723]"
          >
            <X className="w-6 h-6" />
          </button>
          <SafeImage
            src={currentImg}
            alt={product.title}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}

      {/* Size guide modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-[90] bg-[#29231F]/70 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg border border-[#E9DED2] p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-2xl text-[#3E2723]">Size Guide (Inches)</h3>
              <button
                type="button"
                onClick={() => {
                  setSizeGuideOpen(false);
                  notify('Select your ideal fit above.', 'info');
                }}
                aria-label="Close size guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <table className="w-full text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b-2 border-[#3E2723] text-left text-xs uppercase tracking-[0.12em] text-[#3E2723]">
                  <th className="py-2.5">Size</th>
                  <th className="py-2.5">Bust</th>
                  <th className="py-2.5">Waist</th>
                  <th className="py-2.5">Hip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9DED2] font-semibold text-[#4A3028]">
                {[
                  ['XS', '32"', '26"', '35"'],
                  ['S', '34"', '28"', '37"'],
                  ['M', '36"', '30"', '39"'],
                  ['L', '38"', '32"', '41"'],
                  ['XL', '40"', '34"', '43"'],
                  ['XXL', '42"', '36"', '45"'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="py-2.5 font-extrabold text-[#3E2723]">{row[0]}</td>
                    <td className="py-2.5">{row[1]}</td>
                    <td className="py-2.5">{row[2]}</td>
                    <td className="py-2.5">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
