import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import type { Banner, CartSummary, Category, StoreSettings, UserProfile } from '../shared/types.ts';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  loading: boolean;
  settings: StoreSettings;
  categories: Category[];
  banners: Banner[];
  user: UserProfile | null;
  cart: CartSummary;
  wishlistIds: number[];
  adminSetupRequired: boolean;
  razorpayConfigured: boolean;
  route: string;
  navigate: (to: string) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  refreshBootstrap: () => Promise<void>;
  addToCart: (productId: number, size: string, color: string, quantity?: number, openDrawer?: boolean) => Promise<void>;
  updateCartItem: (id: number, patch: { quantity?: number; size?: string; color?: string }) => Promise<void>;
  removeCartItem: (id: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<CartSummary>;
  toggleWishlist: (productId: number) => Promise<void>;
  setSession: (token: string | null, user: UserProfile | null) => Promise<void>;
  logout: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const DEFAULT_SETTINGS: StoreSettings = {
  businessName: 'WAO WOMAN BETUL',
  businessType: "Women's Clothing Store",
  tagline: 'Wow woman betul Har dress me wao feel',
  contactPhone: '7773855295',
  whatsappNumber: '917773855295',
  address: 'Near Ganesh Mandir, Kothi Bazar, Betul, Madhya Pradesh 460001, India.',
  locationShort: 'Kothi Bazar, Betul',
  businessHours: 'Sunday: Closed',
  supportEmail: null,
  instagramUrl: null,
  googleRating: 5.0,
  googleReviewCount: 4,
  freeShippingAbove: 1999,
  flatShippingFee: 99,
  announcements: [
    'Discover Your Perfect Style.',
    'New Collection Now Available.',
    'Upgrade Your Wardrobe with WAO WOMAN.',
  ],
};

const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  shippingFee: 0,
  freeShippingAbove: 1999,
  discountAmount: 0,
  appliedCoupon: null,
  totalAmount: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<{
        settings: StoreSettings;
        categories: Category[];
        banners: Banner[];
        user: UserProfile | null;
        cart: CartSummary;
        wishlistProductIds: number[];
        adminSetupRequired: boolean;
        razorpayConfigured: boolean;
      }>('/api/bootstrap');
      setSettings(data.settings);
      setCategories(data.categories);
      setBanners(data.banners);
      setUser(data.user);
      setCart(data.cart);
      setWishlistIds(data.wishlistProductIds);
      setAdminSetupRequired(data.adminSetupRequired);
      setRazorpayConfigured(data.razorpayConfigured);
    } catch (err) {
      console.error('Bootstrap failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const addToCart = useCallback(
    async (productId: number, size: string, color: string, quantity = 1, openDrawer = true) => {
      try {
        const res = await apiRequest<{ cart: CartSummary }>('/api/cart', {
          method: 'POST',
          body: JSON.stringify({ productId, size, color, quantity }),
        });
        setCart(res.cart);
        notify('Added to your shopping bag.');
        if (openDrawer) setCartDrawerOpen(true);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to add item.', 'error');
      }
    },
    [notify],
  );

  const updateCartItem = useCallback(
    async (id: number, patch: { quantity?: number; size?: string; color?: string }) => {
      try {
        const res = await apiRequest<{ cart: CartSummary }>(`/api/cart/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        setCart(res.cart);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not update bag.', 'error');
      }
    },
    [notify],
  );

  const removeCartItem = useCallback(
    async (id: number) => {
      try {
        const res = await apiRequest<{ cart: CartSummary }>(`/api/cart/${id}`, { method: 'DELETE' });
        setCart(res.cart);
        notify('Item removed from bag.', 'info');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not remove item.', 'error');
      }
    },
    [notify],
  );

  const applyCoupon = useCallback(async (code: string) => {
    const res = await apiRequest<{ cart: CartSummary; discountAmount: number }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    setCart(res.cart);
    return res.cart;
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      try {
        const res = await apiRequest<{ wishlisted: boolean; productIds: number[] }>('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        setWishlistIds(res.productIds);
        notify(res.wishlisted ? 'Saved to your wishlist.' : 'Removed from wishlist.', 'info');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to update wishlist.', 'error');
      }
    },
    [notify],
  );

  const setSession = useCallback(
    async (token: string | null, nextUser: UserProfile | null) => {
      setAuthToken(token);
      setUser(nextUser);
      await refreshBootstrap();
    },
    [refreshBootstrap],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    await refreshBootstrap();
    notify('You have signed out.', 'info');
    navigate('/');
  }, [navigate, notify, refreshBootstrap]);

  return (
    <StoreContext.Provider
      value={{
        loading,
        settings,
        categories,
        banners,
        user,
        cart,
        wishlistIds,
        adminSetupRequired,
        razorpayConfigured,
        route,
        navigate,
        cartDrawerOpen,
        setCartDrawerOpen,
        searchOpen,
        setSearchOpen,
        refreshBootstrap,
        addToCart,
        updateCartItem,
        removeCartItem,
        applyCoupon,
        toggleWishlist,
        setSession,
        logout,
        notify,
      }}
    >
      {children}
      {/* Crisp non-intrusive toast stack */}
      <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[90] flex flex-col gap-2 pointer-events-none w-[min(92vw,380px)]">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-center shadow-lg transition-all ${
              t.tone === 'error'
                ? 'bg-[#6E2626] text-white'
                : t.tone === 'info'
                  ? 'bg-[#4A3028] text-white'
                  : 'bg-[#3E2723] text-white'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
