import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  ALL_SIZES,
  ORDER_STATUSES,
  formatINR,
  type AdminAnalytics,
  type Banner,
  type Category,
  type Coupon,
  type Order,
  type OrderStatus,
  type Product,
  type Review,
  type StoreSettings,
  type UserProfile,
} from '../shared/types.ts';

type AdminTab = 'analytics' | 'products' | 'orders' | 'customers' | 'marketing' | 'reviews' | 'settings';

interface CustomerRow {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

const DEFAULT_IMG = '/src/assets/images/category_kurtis_ethnic_1798346756398.jpg';

export function AdminDashboard() {
  const { user, setSession, logout, refreshBootstrap, notify } = useStore();
  const [adminStatus, setAdminStatus] = useState<{
    needsSetup: boolean;
    passcodeConfigured: boolean;
    hasAdminUser: boolean;
  } | null>(null);

  // First-run setup / login states
  const [setupForm, setSetupForm] = useState({ fullName: '', email: '', password: '' });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [passcode, setPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard states
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);

  // Product modal / form
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [prodForm, setProdForm] = useState({
    title: '',
    sku: '',
    description: '',
    fabric: '',
    careInstructions: '',
    categoryId: 1,
    mrp: 2999,
    sellingPrice: 2199,
    stock: 10,
    sizes: ['S', 'M', 'L', 'XL'],
    colorName: 'Ivory Cream',
    colorHex: '#FAF8F5',
    imageUrl: DEFAULT_IMG,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: false,
    isActive: true,
  });

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FIXED',
    discountValue: 10,
    minOrderValue: 1000,
    maxDiscount: 500,
  });

  useEffect(() => {
    apiRequest<{ needsSetup: boolean; passcodeConfigured: boolean; hasAdminUser: boolean }>('/api/admin/status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const loadAllAdmin = async () => {
    try {
      const [an, pr, ord, cus, cpn, rev, ban, boot] = await Promise.all([
        apiRequest<{ analytics: AdminAnalytics }>('/api/admin/analytics'),
        apiRequest<{ products: Product[]; categories: Category[] }>('/api/admin/products'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ customers: CustomerRow[] }>('/api/admin/customers'),
        apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons'),
        apiRequest<{ reviews: Review[] }>('/api/admin/reviews'),
        apiRequest<{ banners: Banner[] }>('/api/admin/banners'),
        apiRequest<{ settings: StoreSettings }>('/api/bootstrap'),
      ]);
      setAnalytics(an.analytics);
      setProducts(pr.products);
      setCategories(pr.categories);
      if (pr.categories.length && !editingProductId) {
        setProdForm((f) => ({ ...f, categoryId: f.categoryId || pr.categories[0].id }));
      }
      setOrders(ord.orders);
      setCustomers(cus.customers);
      setCoupons(cpn.coupons);
      setReviews(rev.reviews);
      setBanners(ban.banners);
      setSettingsForm(boot.settings);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void loadAllAdmin();
    }
  }, [user?.role]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/admin/claim', {
        method: 'POST',
        body: JSON.stringify(setupForm),
      });
      await setSession(res.token, res.user);
      setAdminStatus({ needsSetup: false, hasAdminUser: true, passcodeConfigured: false });
      notify('Admin account created and secured.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Setup failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      if (res.user.role !== 'ADMIN') {
        throw new Error('This account does not have administrator privileges.');
      }
      await setSession(res.token, res.user);
      notify('Signed in to Admin Dashboard.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/admin/passcode-login', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      await setSession(res.token, res.user);
      notify('Signed in via Admin Passcode.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Incorrect passcode.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  // Access gate
  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="max-w-md mx-auto px-4 py-16 lg:py-24">
        <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#795548]">
              Role-Protected Console
            </p>
            <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">
              {adminStatus?.needsSetup ? 'First-Run Admin Setup' : 'Admin Sign In'}
            </h1>
            {adminStatus?.needsSetup && (
              <p className="text-xs font-medium text-[#4A3028]">
                No admin account exists yet. Claim your administrator credentials below to lock access.
              </p>
            )}
          </div>

          {adminStatus?.needsSetup ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <input
                required
                placeholder="Administrator Name"
                value={setupForm.fullName}
                onChange={(e) => setSetupForm({ ...setupForm, fullName: e.target.value })}
                className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Admin Email"
                value={setupForm.email}
                onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
                className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
              />
              <input
                required
                type="password"
                minLength={8}
                placeholder="Password (min 8 characters)"
                value={setupForm.password}
                onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]"
              >
                {authBusy ? 'Claiming...' : 'Create Admin Account'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {adminStatus?.passcodeConfigured && (
                <form onSubmit={handlePasscodeLogin} className="space-y-3 pb-5 border-b border-[#E9DED2]">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028]">
                    Admin Passcode
                  </label>
                  <input
                    required
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter server ADMIN_PASSCODE"
                    className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-3 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.14em]"
                  >
                    Enter with Passcode
                  </button>
                </form>
              )}
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <input
                  required
                  type="email"
                  placeholder="Admin Email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
                />
                <input
                  required
                  type="password"
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
                />
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]"
                >
                  {authBusy ? 'Signing in...' : 'Sign In as Admin'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  const startNewProduct = () => {
    setEditingProductId(null);
    setProdForm({
      title: '',
      sku: `WW-${Date.now().toString().slice(-4)}`,
      description: '',
      fabric: '',
      careInstructions: '',
      categoryId: categories[0]?.id || 1,
      mrp: 2999,
      sellingPrice: 2199,
      stock: 10,
      sizes: ['S', 'M', 'L', 'XL'],
      colorName: 'Ivory Cream',
      colorHex: '#FAF8F5',
      imageUrl: DEFAULT_IMG,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      isDemo: false,
      isActive: true,
    });
    setShowProductForm(true);
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdForm({
      title: p.title,
      sku: p.sku,
      description: p.description,
      fabric: p.fabric,
      careInstructions: p.careInstructions,
      categoryId: p.categoryId,
      mrp: p.mrp,
      sellingPrice: p.sellingPrice,
      stock: p.stock,
      sizes: p.sizes,
      colorName: p.colors[0]?.name || 'Ivory Cream',
      colorHex: p.colors[0]?.hex || '#FAF8F5',
      imageUrl: p.images[0]?.url || DEFAULT_IMG,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      isDemo: p.isDemo,
      isActive: p.isActive,
    });
    setShowProductForm(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: prodForm.title,
      sku: prodForm.sku,
      description: prodForm.description,
      fabric: prodForm.fabric,
      careInstructions: prodForm.careInstructions,
      categoryId: Number(prodForm.categoryId),
      mrp: Number(prodForm.mrp),
      sellingPrice: Number(prodForm.sellingPrice),
      stock: Number(prodForm.stock),
      sizes: prodForm.sizes,
      colors: [{ name: prodForm.colorName, hex: prodForm.colorHex }],
      images: [prodForm.imageUrl],
      isFeatured: prodForm.isFeatured,
      isNewArrival: prodForm.isNewArrival,
      isBestSeller: prodForm.isBestSeller,
      isDemo: prodForm.isDemo,
      isActive: prodForm.isActive,
    };
    try {
      if (editingProductId) {
        await apiRequest(`/api/admin/products/${editingProductId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Product updated.');
      } else {
        await apiRequest('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        notify('Product added.');
      }
      setShowProductForm(false);
      await loadAllAdmin();
      await refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    }
  };

  const deleteProduct = async (id: number) => {
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
    notify('Product removed.', 'info');
    await loadAllAdmin();
  };

  const updateOrderStatus = async (orderId: number, orderStatus: OrderStatus) => {
    await apiRequest(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ orderStatus }),
    });
    notify(`Order updated to ${orderStatus}.`);
    await loadAllAdmin();
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', { method: 'POST', body: JSON.stringify(couponForm) });
      setCouponForm({ code: '', discountType: 'PERCENT', discountValue: 10, minOrderValue: 1000, maxDiscount: 500 });
      notify('Coupon created.');
      await loadAllAdmin();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create coupon.', 'error');
    }
  };

  const moderateReview = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    await apiRequest(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, verified: status === 'APPROVED' }),
    });
    notify(`Review marked ${status}.`);
    await loadAllAdmin();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      await apiRequest('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settingsForm) });
      notify('Business settings updated.');
      await refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update settings.', 'error');
    }
  };

  const saveBanner = async (b: Banner) => {
    try {
      await apiRequest(`/api/admin/banners/${b.id}`, { method: 'PUT', body: JSON.stringify(b) });
      notify('Homepage banner saved.');
      await refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save banner.', 'error');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8 min-h-[80vh]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E9DED2] pb-6">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#795548]">Store Management</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">Admin Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="px-5 py-2.5 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.12em]"
        >
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E9DED2] pb-3">
        {(
          [
            ['analytics', 'Analytics'],
            ['products', `Products (${products.length})`],
            ['orders', `Orders (${orders.length})`],
            ['customers', `Customers (${customers.length})`],
            ['marketing', 'Coupons & Banners'],
            ['reviews', `Reviews (${reviews.length})`],
            ['settings', 'Business Settings'],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
              tab === key ? 'bg-[#3E2723] text-white' : 'bg-[#FAF8F5] text-[#4A3028] hover:bg-[#E9DED2]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            {[
              ['Total Revenue', formatINR(analytics.totalRevenue)],
              ['Total Orders', analytics.totalOrders],
              ['Pending Orders', analytics.pendingOrders],
              ['Delivered Orders', analytics.deliveredOrders],
              ['Units Sold', analytics.totalSales],
              ['Customers', analytics.totalCustomers],
              ['Catalog Products', analytics.totalProducts],
              ['Best Sellers', analytics.bestSellingProducts.length],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-[#FAF8F5] border border-[#E9DED2] p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#795548]">{label}</p>
                <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#3E2723] mt-1">{val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E9DED2] p-6">
            <h2 className="font-display font-bold text-2xl text-[#3E2723] mb-6">Monthly Revenue</h2>
            {analytics.monthlyRevenue.length === 0 ? (
              <p className="text-sm text-[#795548] py-12 text-center">
                No completed orders recorded yet. Real revenue charts will populate automatically as orders arrive.
              </p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9DED2" />
                    <XAxis dataKey="month" stroke="#4A3028" />
                    <YAxis stroke="#4A3028" />
                    <Tooltip formatter={(value) => formatINR(Number(value))} />
                    <Bar dataKey="revenue" fill="#3E2723" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display font-bold text-2xl text-[#3E2723]">Product Inventory</h2>
            <button
              type="button"
              onClick={startNewProduct}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>

          {showProductForm && (
            <form onSubmit={saveProduct} className="bg-[#FAF8F5] border border-[#E9DED2] p-6 space-y-4">
              <h3 className="font-display font-bold text-xl text-[#3E2723]">
                {editingProductId ? 'Edit Product' : 'New Product'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input required placeholder="Product Title" value={prodForm.title} onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm md:col-span-2" />
                <input required placeholder="SKU" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm uppercase" />
                <select value={prodForm.categoryId} onChange={(e) => setProdForm({ ...prodForm, categoryId: Number(e.target.value) })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input required type="number" placeholder="MRP" value={prodForm.mrp} onChange={(e) => setProdForm({ ...prodForm, mrp: Number(e.target.value) })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm tabular-nums" />
                <input required type="number" placeholder="Selling Price" value={prodForm.sellingPrice} onChange={(e) => setProdForm({ ...prodForm, sellingPrice: Number(e.target.value) })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm tabular-nums" />
                <input required type="number" placeholder="Stock" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: Number(e.target.value) })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm tabular-nums" />
                <input required placeholder="Color Name" value={prodForm.colorName} onChange={(e) => setProdForm({ ...prodForm, colorName: e.target.value })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
                <input required placeholder="Image URL" value={prodForm.imageUrl} onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })} className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
              </div>
              <textarea required rows={2} placeholder="Product description" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
              <div className="flex flex-wrap gap-2">
                {ALL_SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setProdForm((f) => ({
                        ...f,
                        sizes: f.sizes.includes(s) ? f.sizes.filter((x) => x !== s) : [...f.sizes, s],
                      }))
                    }
                    className={`px-3 py-1.5 text-xs font-bold border ${prodForm.sizes.includes(s) ? 'bg-[#3E2723] text-white border-[#3E2723]' : 'bg-white border-[#E9DED2]'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-5 text-xs font-bold text-[#3E2723]">
                <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.isFeatured} onChange={(e) => setProdForm({ ...prodForm, isFeatured: e.target.checked })} /> Featured</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.isNewArrival} onChange={(e) => setProdForm({ ...prodForm, isNewArrival: e.target.checked })} /> New Arrival</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.isBestSeller} onChange={(e) => setProdForm({ ...prodForm, isBestSeller: e.target.checked })} /> Best Seller</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.isDemo} onChange={(e) => setProdForm({ ...prodForm, isDemo: e.target.checked })} /> Demo Item</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.isActive} onChange={(e) => setProdForm({ ...prodForm, isActive: e.target.checked })} /> Active</label>
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2.5 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]">Save Product</button>
                <button type="button" onClick={() => setShowProductForm(false)} className="px-6 py-2.5 border border-[#3E2723] text-xs font-bold uppercase tracking-[0.14em]">Cancel</button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-[#E9DED2]">
            <table className="w-full text-sm text-left tabular-nums">
              <thead className="bg-[#FAF8F5] text-xs uppercase tracking-[0.1em] text-[#3E2723] border-b border-[#E9DED2]">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9DED2]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-bold text-[#795548]">{p.sku}</td>
                    <td className="p-3 font-bold text-[#29231F]">{p.title}{p.isDemo ? ' (Demo)' : ''}</td>
                    <td className="p-3">{p.categoryName}</td>
                    <td className="p-3 font-bold">{formatINR(p.sellingPrice)}</td>
                    <td className="p-3">{p.stock}</td>
                    <td className="p-3 flex gap-2">
                      <button type="button" onClick={() => startEditProduct(p)} className="text-xs font-bold uppercase text-[#3E2723] underline">Edit</button>
                      <button type="button" onClick={() => void deleteProduct(p.id)} aria-label="Delete product" className="text-[#6E2626]"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <p className="text-sm text-[#795548] py-10 text-center bg-[#FAF8F5] border border-[#E9DED2]">No customer orders placed yet.</p>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="border border-[#E9DED2] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 text-sm tabular-nums">
                  <p className="font-extrabold text-[#3E2723]">{ord.orderNumber} · {formatINR(ord.totalAmount)}</p>
                  <p className="text-[#4A3028] font-semibold">{ord.customerName} · {ord.customerPhone} · {ord.city}</p>
                  <p className="text-xs text-[#795548]">{ord.paymentMethod} ({ord.paymentStatus}) · {ord.items.length} item(s)</p>
                </div>
                <select
                  value={ord.orderStatus}
                  onChange={(e) => void updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                  className="border border-[#3E2723] px-3 py-2 text-xs font-bold uppercase text-[#3E2723] bg-white"
                >
                  {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'customers' && (
        <div className="overflow-x-auto border border-[#E9DED2]">
          <table className="w-full text-sm text-left tabular-nums">
            <thead className="bg-[#FAF8F5] text-xs uppercase text-[#3E2723] border-b border-[#E9DED2]">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Email</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Total Spent</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9DED2]">
              {customers.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-[#795548]">No registered customers yet.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3 font-bold">{c.fullName}</td>
                    <td className="p-3">{c.email}</td>
                    <td className="p-3">{c.orderCount}</td>
                    <td className="p-3 font-bold">{formatINR(c.totalSpent)}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/customers/${c.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isActive: !c.isActive }),
                          });
                          await loadAllAdmin();
                        }}
                        className="text-xs font-bold uppercase underline text-[#3E2723]"
                      >
                        {c.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#3E2723]">Discount Coupons</h2>
            <form onSubmit={createCoupon} className="bg-[#FAF8F5] border border-[#E9DED2] p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Code (e.g. FESTIVE10)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} className="bg-white border border-[#E9DED2] px-3 py-2 text-sm uppercase" />
                <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value as 'PERCENT' | 'FIXED' })} className="bg-white border border-[#E9DED2] px-3 py-2 text-sm">
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FIXED">Flat (₹)</option>
                </select>
                <input required type="number" placeholder="Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })} className="bg-white border border-[#E9DED2] px-3 py-2 text-sm tabular-nums" />
                <input required type="number" placeholder="Min Order" value={couponForm.minOrderValue} onChange={(e) => setCouponForm({ ...couponForm, minOrderValue: Number(e.target.value) })} className="bg-white border border-[#E9DED2] px-3 py-2 text-sm tabular-nums" />
              </div>
              <button type="submit" className="px-5 py-2.5 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.12em]">Create Coupon</button>
            </form>
            <div className="space-y-2">
              {coupons.map((cpn) => (
                <div key={cpn.id} className="border border-[#E9DED2] p-4 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-extrabold text-[#3E2723]">{cpn.code}</p>
                    <p className="text-xs text-[#795548] tabular-nums">
                      {cpn.discountType === 'PERCENT' ? `${cpn.discountValue}% off` : `₹${cpn.discountValue} off`} · Min ₹{cpn.minOrderValue} · Used {cpn.usedCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/coupons/${cpn.id}`, { method: 'DELETE' });
                      await loadAllAdmin();
                    }}
                    className="text-[#6E2626]"
                    aria-label="Delete coupon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#3E2723]">Homepage Hero Banner</h2>
            {banners.map((b) => (
              <div key={b.id} className="bg-[#FAF8F5] border border-[#E9DED2] p-5 space-y-3">
                <input
                  value={b.headline}
                  onChange={(e) => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, headline: e.target.value } : x)))}
                  className="w-full bg-white border border-[#E9DED2] px-3 py-2 text-sm font-bold"
                />
                <textarea
                  rows={2}
                  value={b.subtext}
                  onChange={(e) => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, subtext: e.target.value } : x)))}
                  className="w-full bg-white border border-[#E9DED2] px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => void saveBanner(b)}
                  className="px-5 py-2.5 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.12em]"
                >
                  Save Banner
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-[#795548] py-10 text-center bg-[#FAF8F5] border border-[#E9DED2]">
              No submitted reviews awaiting moderation.
            </p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="border border-[#E9DED2] p-5 flex flex-wrap justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <p className="font-bold text-[#3E2723]">{r.author} · {r.rating}/5 · {r.status}</p>
                  <p className="text-sm text-[#4A3028]">{r.comment}</p>
                </div>
                <div className="flex gap-2 h-fit">
                  <button type="button" onClick={() => void moderateReview(r.id, 'APPROVED')} className="px-3 py-2 bg-[#3E2723] text-white text-xs font-bold uppercase">Approve</button>
                  <button type="button" onClick={() => void moderateReview(r.id, 'REJECTED')} className="px-3 py-2 border border-[#3E2723] text-xs font-bold uppercase">Reject</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && settingsForm && (
        <form onSubmit={saveSettings} className="max-w-2xl bg-[#FAF8F5] border border-[#E9DED2] p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Editable Business Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input value={settingsForm.businessName} onChange={(e) => setSettingsForm({ ...settingsForm, businessName: e.target.value })} placeholder="Business Name" className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
            <input value={settingsForm.contactPhone} onChange={(e) => setSettingsForm({ ...settingsForm, contactPhone: e.target.value })} placeholder="Phone" className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
            <input value={settingsForm.whatsappNumber} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })} placeholder="WhatsApp Number" className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
            <input value={settingsForm.businessHours} onChange={(e) => setSettingsForm({ ...settingsForm, businessHours: e.target.value })} placeholder="Business Hours" className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
            <input value={settingsForm.supportEmail || ''} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value || null })} placeholder="Support Email (optional)" className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
            <input value={settingsForm.instagramUrl || ''} onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value || null })} placeholder="Instagram URL (optional)" className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
          </div>
          <input value={settingsForm.address} onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })} placeholder="Full Address" className="w-full bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
          <input value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} placeholder="Tagline" className="w-full bg-white border border-[#E9DED2] px-3 py-2.5 text-sm" />
          <button type="submit" className="px-7 py-3 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]">
            Save Business Details
          </button>
        </form>
      )}
    </div>
  );
}
