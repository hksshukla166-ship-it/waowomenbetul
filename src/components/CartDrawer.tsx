import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';

export function CartDrawer() {
  const { cart, cartDrawerOpen, setCartDrawerOpen, updateCartItem, removeCartItem, navigate } = useStore();
  if (!cartDrawerOpen) return null;

  const remainingForFree = Math.max(0, cart.freeShippingAbove - cart.subtotal);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div className="absolute inset-0 bg-[#29231F]/60 backdrop-blur-[2px]" onClick={() => setCartDrawerOpen(false)} />
      <aside className="relative w-[min(100vw,440px)] h-full bg-white flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E9DED2] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#3E2723]" />
            <h2 className="font-display font-bold text-xl text-[#3E2723]">
              Shopping Bag <span className="font-sans text-sm font-bold text-[#795548] tabular-nums">({cart.itemCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#29231F] hover:text-[#795548]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.items.length > 0 && (
          <div className="px-6 py-3 bg-[#FAF8F5] border-b border-[#E9DED2] text-xs font-bold text-[#4A3028]">
            {remainingForFree === 0
              ? 'Complimentary shipping unlocked on your order.'
              : `Add ${formatINR(remainingForFree)} more for complimentary shipping.`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#E9DED2]">
          {cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-[#C6A477] mb-4" />
              <p className="font-display font-bold text-xl text-[#3E2723] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#795548] mb-6 max-w-[260px]">
                Explore our latest kurtis, sarees, dresses, and co-ord sets crafted for bold confidence.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="px-7 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.id} className="py-4 flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate(`/product/${item.slug}`);
                  }}
                  className="w-20 h-26 shrink-0 bg-[#FAF8F5] overflow-hidden"
                >
                  <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover object-top" />
                </button>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartDrawerOpen(false);
                          navigate(`/product/${item.slug}`);
                        }}
                        className="text-left text-sm font-bold text-[#29231F] hover:text-[#795548] line-clamp-2"
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeCartItem(item.id)}
                        aria-label="Remove item"
                        className="text-[#795548] hover:text-[#6E2626] p-1 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#795548] mt-1">
                      Size: {item.size} · {item.color}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3">
                    <div className="flex items-center border border-[#E9DED2]">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => void updateCartItem(item.id, { quantity: item.quantity - 1 })}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#3E2723] disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => void updateCartItem(item.id, { quantity: item.quantity + 1 })}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#3E2723]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-extrabold text-[#3E2723] tabular-nums">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E9DED2] bg-[#FAF8F5] space-y-3">
            <div className="flex justify-between text-sm font-semibold text-[#4A3028]">
              <span>Subtotal</span>
              <span className="tabular-nums font-bold text-[#29231F]">{formatINR(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold text-[#795548]">
              <span>Shipping</span>
              <span className="tabular-nums">{cart.shippingFee === 0 ? 'Complimentary' : formatINR(cart.shippingFee)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#3E2723] pt-2 border-t border-[#E9DED2]">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(cart.totalAmount)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-3 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.12em] hover:bg-white transition-colors"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#4A3028] transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
