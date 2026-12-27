import { useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, type Product } from '../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, toggleWishlist, wishlistIds } = useStore();
  const [selectedSize, setSelectedSize] = useState(product.sizes[1] || product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || 'Ivory');
  const wishlisted = wishlistIds.includes(product.id);

  const primaryImg = product.images[0]?.url;
  const secondaryImg = product.images[1]?.url;

  return (
    <article className="group flex flex-col h-full bg-white border border-[#E9DED2]/80 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(62,39,35,0.28)]">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#FAF8F5]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block w-full h-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E2723]"
          aria-label={`View ${product.title}`}
        >
          <SafeImage
            src={primaryImg}
            alt={product.title}
            fallbackTitle={product.categoryName}
            className={`w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04] ${
              secondaryImg ? 'group-hover:opacity-0' : ''
            }`}
          />
          {secondaryImg && (
            <SafeImage
              src={secondaryImg}
              alt={`${product.title} alternate view`}
              fallbackTitle={product.categoryName}
              className="w-full h-full object-cover object-top absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </button>

        {/* At most 1 quiet square editorial tag */}
        {(product.isBestSeller || product.isNewArrival) && (
          <span className="absolute top-3 left-3 bg-[#3E2723] text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] pointer-events-none">
            {product.isBestSeller ? 'Best Seller' : 'New Arrival'}
          </span>
        )}

        <button
          type="button"
          onClick={() => void toggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-white/95 text-[#3E2723] hover:bg-[#3E2723] hover:text-white transition-colors"
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#3E2723] text-[#3E2723] group-hover:fill-current' : ''}`} />
        </button>

        <button
          type="button"
          disabled={product.stock === 0}
          onClick={() => void addToCart(product.id, selectedSize, selectedColor, 1, true)}
          className="absolute bottom-0 inset-x-0 bg-[#3E2723]/95 text-white py-3 text-[11px] font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 translate-y-full group-hover:translate-y-0 focus-visible:translate-y-0 transition-transform duration-200 disabled:bg-[#795548] disabled:cursor-not-allowed"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          {product.stock === 0 ? 'Out of Stock' : 'Quick Add'}
        </button>
      </div>

      <div className="flex flex-col flex-1 p-4 sm:p-5 gap-2.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#795548]">
          <span>
            {product.categoryName}
            {product.isDemo ? ' · Demo' : ''}
          </span>
          {product.discountPercent > 0 && (
            <span className="font-bold text-[#3E2723] tabular-nums">{product.discountPercent}% Off</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="text-left font-bold text-[15px] leading-snug text-[#29231F] hover:text-[#795548] transition-colors line-clamp-2"
        >
          {product.title}
        </button>

        <div className="flex items-baseline gap-2.5 tabular-nums">
          <span className="text-lg font-extrabold text-[#3E2723]">{formatINR(product.sellingPrice)}</span>
          {product.mrp > product.sellingPrice && (
            <span className="text-xs font-semibold text-[#795548]/80 line-through">{formatINR(product.mrp)}</span>
          )}
        </div>

        {/* Size and color selectors */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E9DED2]/70 mt-auto">
          <div className="flex items-center gap-1 flex-wrap" aria-label="Select size">
            {product.sizes.slice(0, 5).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(sz)}
                className={`min-w-[26px] px-1 py-0.5 text-[10px] font-bold uppercase transition-colors ${
                  selectedSize === sz
                    ? 'bg-[#3E2723] text-white'
                    : 'bg-[#FAF8F5] text-[#4A3028] hover:bg-[#E9DED2]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0" aria-label="Select color">
            {product.colors.slice(0, 3).map((col) => (
              <button
                key={col.name}
                type="button"
                title={col.name}
                onClick={() => setSelectedColor(col.name)}
                style={{ backgroundColor: col.hex }}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  selectedColor === col.name ? 'border-[#3E2723] scale-110 ring-1 ring-[#C6A477] ring-offset-1' : 'border-[#29231F]/25'
                }`}
                aria-label={`Color ${col.name}`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="mt-1.5 w-full py-2.5 border border-[#3E2723] text-[#3E2723] text-[11px] font-bold uppercase tracking-[0.14em] hover:bg-[#3E2723] hover:text-white transition-colors"
        >
          View Details
        </button>
      </div>
    </article>
  );
}
