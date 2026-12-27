import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR, type Address, type Order, type UserProfile } from '../shared/types.ts';

export function AccountPage({ initialTab = 'orders' }: { initialTab?: 'orders' | 'addresses' | 'profile' }) {
  const { user, logout, navigate, notify, refreshBootstrap } = useStore();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [addrForm, setAddrForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    street: '',
    city: 'Betul',
    state: 'Madhya Pradesh',
    pinCode: '460001',
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.phone || '');
    apiRequest<{ orders: Order[] }>('/api/orders/mine').then((r) => setOrders(r.orders)).catch(() => {});
    apiRequest<{ addresses: Address[] }>('/api/addresses').then((r) => setAddresses(r.addresses)).catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">Sign in to view your account</h1>
        <p className="text-sm text-[#795548]">Track orders, manage saved addresses, and update your profile.</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-7 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="px-7 py-3 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.14em]"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phone }),
      });
      await refreshBootstrap();
      notify('Profile updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/addresses', { method: 'POST', body: JSON.stringify(addrForm) });
      const res = await apiRequest<{ addresses: Address[] }>('/api/addresses');
      setAddresses(res.addresses);
      setAddrForm({ ...addrForm, street: '' });
      notify('Address saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save address.', 'error');
    }
  };

  const removeAddress = async (id: number) => {
    await apiRequest(`/api/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    notify('Address deleted.', 'info');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E9DED2] pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">My Account</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
            Welcome, {user.fullName}
          </h1>
          <p className="text-xs font-semibold text-[#795548] mt-1">{user.email}</p>
        </div>
        <div className="flex gap-3">
          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-5 py-2.5 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.12em]"
            >
              Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="px-5 py-2.5 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.12em]"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="flex gap-6 border-b border-[#E9DED2]">
        {[
          ['orders', 'Order History'],
          ['addresses', 'Saved Addresses'],
          ['profile', 'Profile Details'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as 'orders' | 'addresses' | 'profile')}
            className={`pb-3 text-xs font-extrabold uppercase tracking-[0.14em] border-b-2 transition-colors ${
              tab === k ? 'border-[#3E2723] text-[#3E2723]' : 'border-transparent text-[#795548]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#FAF8F5] border border-[#E9DED2] p-10 text-center space-y-4">
              <p className="font-display font-bold text-2xl text-[#3E2723]">No orders yet</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-7 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            orders.map((ord) => (
              <article key={ord.id} className="border border-[#E9DED2] p-6 space-y-4">
                <div className="flex flex-wrap justify-between gap-2 pb-3 border-b border-[#E9DED2] tabular-nums">
                  <div>
                    <p className="font-extrabold text-[#3E2723]">{ord.orderNumber}</p>
                    <p className="text-xs font-semibold text-[#795548]">
                      {new Date(ord.createdAt).toLocaleDateString('en-IN')} · {ord.paymentMethod} · Payment: {ord.paymentStatus}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-lg text-[#3E2723]">{formatINR(ord.totalAmount)}</p>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#795548]">{ord.orderStatus}</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-sm text-[#4A3028]">
                  {ord.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>{item.productTitle} ({item.size}, {item.color}) × {item.quantity}</span>
                      <span className="font-bold tabular-nums">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            {addresses.length === 0 ? (
              <p className="text-sm font-medium text-[#795548]">No saved addresses yet.</p>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="border border-[#E9DED2] p-5 flex justify-between gap-4">
                  <div className="text-sm space-y-1 text-[#4A3028]">
                    <p className="font-bold text-[#3E2723]">{addr.fullName}</p>
                    <p>{addr.street}</p>
                    <p>{addr.city}, {addr.state} {addr.pinCode}</p>
                    <p className="tabular-nums">{addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeAddress(addr.id)}
                    aria-label="Delete address"
                    className="text-[#795548] hover:text-[#6E2626] h-fit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
          <form onSubmit={addAddress} className="bg-[#FAF8F5] border border-[#E9DED2] p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#3E2723]">Add New Address</h2>
            <input
              required
              placeholder="Full Name"
              value={addrForm.fullName}
              onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
              className="w-full bg-white border border-[#E9DED2] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Mobile Number"
              value={addrForm.phone}
              onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              className="w-full bg-white border border-[#E9DED2] px-3.5 py-2.5 text-sm tabular-nums"
            />
            <input
              required
              placeholder="House / Street Address"
              value={addrForm.street}
              onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
              className="w-full bg-white border border-[#E9DED2] px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm"
              />
              <input
                required
                maxLength={6}
                placeholder="PIN"
                value={addrForm.pinCode}
                onChange={(e) => setAddrForm({ ...addrForm, pinCode: e.target.value.replace(/\D/g, '') })}
                className="bg-white border border-[#E9DED2] px-3 py-2.5 text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.14em]"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="max-w-lg bg-[#FAF8F5] border border-[#E9DED2] p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Update Profile</h2>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Full Name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Mobile Number
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-7 py-3 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.14em]"
          >
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
}
