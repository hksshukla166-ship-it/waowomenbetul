import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../shared/types.ts';

export function CartPage() {
  const { cart, updateCartItem, removeCartItem, applyCoupon, navigate, notify } = useStore();
  const [couponInput, setCouponInput] = useState(cart.appliedCoupon || '');
  const [couponBusy, setCouponBusy] = useState(false);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    try {
      const updated = await applyCoupon(couponInput.trim());
      notify(`Coupon ${updated.appliedCoupon} applied.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
    } finally {
      setCouponBusy(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <ShoppingBag className="w-12 h-12 mx-auto text-[#C6A477]" />
        <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">Your shopping bag is empty</h1>
        <p className="text-sm font-medium text-[#795548]">
          Discover timeless kurtis, sarees, dresses, and co-ord sets crafted for bold confidence.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-8 py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]"
        >
          Shop Collection
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#3E2723] mb-10">
        Shopping Bag
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 divide-y divide-[#E9DED2] border-y border-[#E9DED2]">
          {cart.items.map((item) => (
            <div key={item.id} className="py-6 flex flex-col sm:flex-row gap-5">
              <button
                type="button"
                onClick={() => navigate(`/product/${item.slug}`)}
                className="w-28 aspect-[3/4] bg-[#FAF8F5] overflow-hidden shrink-0"
              >
                <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover object-top" />
              </button>
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#795548]">
                      {item.categoryName}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${item.slug}`)}
                      className="text-left font-bold text-lg text-[#29231F] hover:text-[#795548]"
                    >
                      {item.title}
                    </button>
                    <p className="mt-1 text-sm font-extrabold text-[#3E2723] tabular-nums">
                      {formatINR(item.unitPrice)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeCartItem(item.id)}
                    className="p-2 text-[#795548] hover:text-[#6E2626]"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-[11px] font-bold uppercase text-[#795548] flex items-center gap-2">
                      Size
                      <select
                        value={item.size}
                        onChange={(e) => void updateCartItem(item.id, { size: e.target.value })}
                        className="border border-[#E9DED2] px-2.5 py-1.5 text-xs font-bold text-[#3E2723] bg-white"
                      >
                        {item.availableSizes.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[11px] font-bold uppercase text-[#795548] flex items-center gap-2">
                      Color
                      <select
                        value={item.color}
                        onChange={(e) => void updateCartItem(item.id, { color: e.target.value })}
                        className="border border-[#E9DED2] px-2.5 py-1.5 text-xs font-bold text-[#3E2723] bg-white"
                      >
                        {item.availableColors.map((c) => (
                          <option key={c.name} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </label>
                    <div className="flex items-center border border-[#E9DED2]">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => void updateCartItem(item.id, { quantity: item.quantity - 1 })}
                        className="w-8 h-8 flex items-center justify-center text-[#3E2723] disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => void updateCartItem(item.id, { quantity: item.quantity + 1 })}
                        className="w-8 h-8 flex items-center justify-center text-[#3E2723]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <span className="text-lg font-extrabold text-[#3E2723] tabular-nums">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-[#FAF8F5] border border-[#E9DED2] p-6 sm:p-8 h-fit space-y-6">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Order Summary</h2>

          <form onSubmit={handleCoupon} className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon code"
              className="flex-1 bg-white border border-[#E9DED2] px-3.5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] focus:outline-none focus:border-[#3E2723]"
            />
            <button
              type="submit"
              disabled={couponBusy}
              className="px-4 py-2.5 bg-[#4A3028] text-white text-xs font-bold uppercase tracking-[0.12em]"
            >
              Apply
            </button>
          </form>

          <div className="space-y-3 text-sm font-semibold text-[#4A3028] border-t border-[#E9DED2] pt-5 tabular-nums">
            <div className="flex justify-between">
              <span>Subtotal ({cart.itemCount} items)</span>
              <span className="font-bold text-[#29231F]">{formatINR(cart.subtotal)}</span>
            </div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-[#3E2723]">
                <span>Coupon Discount ({cart.appliedCoupon})</span>
                <span className="font-bold">−{formatINR(cart.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="font-bold text-[#29231F]">
                {cart.shippingFee === 0 ? 'Complimentary' : formatINR(cart.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-[#3E2723] pt-4 border-t border-[#E9DED2]">
              <span>Total</span>
              <span>{formatINR(cart.totalAmount)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(cart.appliedCoupon ? `/checkout?coupon=${encodeURIComponent(cart.appliedCoupon)}` : '/checkout')}
            className="w-full py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-[#4A3028] transition-colors"
          >
            Proceed to Checkout
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="w-full py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#795548] hover:text-[#3E2723]"
          >
            Continue Shopping
          </button>
        </aside>
      </div>
    </div>
  );
}
