import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR, type Address, type Order } from '../shared/types.ts';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutPage() {
  const { cart, user, razorpayConfigured, route, refreshBootstrap, navigate, notify } = useStore();
  const initialCoupon = new URLSearchParams(route.split('?')[1] || '').get('coupon') || '';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Betul');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [pinCode, setPinCode] = useState('460001');
  const [notes, setNotes] = useState('');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'RAZORPAY'>('COD');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.fullName);
    setCustomerEmail((prev) => prev || user.email);
    setCustomerPhone((prev) => prev || user.phone || '');
    apiRequest<{ addresses: Address[] }>('/api/addresses')
      .then((res) => setSavedAddresses(res.addresses))
      .catch(() => {});
  }, [user]);

  const applySavedAddress = (addr: Address) => {
    setCustomerName(addr.fullName);
    setCustomerPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setStateName(addr.state);
    setPinCode(addr.pinCode);
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          street,
          city,
          state: stateName,
          pinCode,
          notes,
          couponCode: couponCode || null,
          paymentMethod,
        }),
      });
      const created = res.order;

      if (paymentMethod === 'RAZORPAY') {
        const rzpInit = await apiRequest<{
          keyId: string;
          razorpayOrderId: string;
          amount: number;
          currency: string;
        }>('/api/payments/razorpay/order', {
          method: 'POST',
          body: JSON.stringify({ orderNumber: created.orderNumber }),
        });

        if (!window.Razorpay) {
          throw new Error('Razorpay checkout library is still loading. Please retry or choose Cash on Delivery.');
        }

        const rzp = new window.Razorpay({
          key: rzpInit.keyId,
          amount: rzpInit.amount,
          currency: rzpInit.currency,
          name: 'WAO WOMAN BETUL',
          description: `Order ${created.orderNumber}`,
          order_id: rzpInit.razorpayOrderId,
          prefill: { name: customerName, email: customerEmail, contact: customerPhone },
          theme: { color: '#3E2723' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verified = await apiRequest<{ order: Order }>('/api/payments/razorpay/verify', {
                method: 'POST',
                body: JSON.stringify({
                  orderNumber: created.orderNumber,
                  ...response,
                }),
              });
              setConfirmedOrder(verified.order);
              await refreshBootstrap();
              notify('Payment verified and order confirmed.');
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Payment verification failed.', 'error');
            }
          },
        });
        rzp.open();
        setPlacing(false);
        return;
      }

      setConfirmedOrder(created);
      await refreshBootstrap();
      notify(`Order ${created.orderNumber} confirmed.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to place order.', 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 lg:py-24">
        <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 sm:p-12 text-center space-y-6">
          <CheckCircle2 className="w-12 h-12 text-[#3E2723] mx-auto" />
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#795548]">
              Order Confirmed
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
              Thank you, {confirmedOrder.customerName}
            </h1>
            <p className="text-sm font-bold text-[#4A3028] tabular-nums">
              Order ID: {confirmedOrder.orderNumber} · Status: {confirmedOrder.orderStatus}
            </p>
          </div>
          <div className="bg-white border border-[#E9DED2] p-6 text-left space-y-3 text-sm tabular-nums">
            <p className="font-bold text-[#3E2723]">Delivery Address</p>
            <p className="text-[#4A3028]">
              {confirmedOrder.street}, {confirmedOrder.city}, {confirmedOrder.state} {confirmedOrder.pinCode}
            </p>
            <div className="pt-3 border-t border-[#E9DED2] space-y-1.5">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span className="text-[#4A3028]">
                    {item.productTitle} ({item.size}, {item.color}) × {item.quantity}
                  </span>
                  <span className="font-bold text-[#3E2723]">{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#E9DED2] flex justify-between font-extrabold text-lg text-[#3E2723]">
              <span>Total ({confirmedOrder.paymentMethod})</span>
              <span>{formatINR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/track-order?orderNumber=${encodeURIComponent(confirmedOrder.orderNumber)}`)}
              className="px-7 py-3.5 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-7 py-3.5 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.14em]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">Your bag is empty</h1>
        <p className="text-sm text-[#795548]">Add items to your shopping bag before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-8 py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]"
        >
          Browse Collection
        </button>
      </div>
    );
  }

  const canAdvanceStep1 =
    customerName.trim().length >= 2 &&
    customerPhone.trim().length >= 10 &&
    customerEmail.includes('@');
  const canAdvanceStep2 =
    street.trim().length >= 5 &&
    city.trim().length >= 2 &&
    stateName.trim().length >= 2 &&
    /^[1-9][0-9]{5}$/.test(pinCode.trim());

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#3E2723] mb-4">
        Checkout
      </h1>
      <div className="flex items-center gap-6 text-xs font-extrabold uppercase tracking-[0.14em] mb-10 border-b border-[#E9DED2] pb-4">
        {[
          [1, '01. Contact'],
          [2, '02. Shipping'],
          [3, '03. Payment'],
        ].map(([num, label]) => (
          <button
            key={num}
            type="button"
            onClick={() => setStep(num as 1 | 2 | 3)}
            className={step === num ? 'text-[#3E2723] underline underline-offset-8' : 'text-[#795548]/70'}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          {step === 1 && (
            <section className="border border-[#E9DED2] p-6 sm:p-8 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#3E2723]">Contact Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    Full Name
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    Mobile Number
                  </label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm tabular-nums focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={!canAdvanceStep1}
                onClick={() => setStep(2)}
                className="px-8 py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] disabled:opacity-40"
              >
                Continue to Shipping
              </button>
            </section>
          )}

          {step === 2 && (
            <section className="border border-[#E9DED2] p-6 sm:p-8 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#3E2723]">Shipping Address</h2>
              {savedAddresses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="px-3 py-2 bg-[#FAF8F5] border border-[#E9DED2] text-xs font-bold text-[#3E2723] hover:border-[#3E2723]"
                    >
                      Use: {addr.city} ({addr.pinCode})
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    House / Street Address
                  </label>
                  <input
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="House no., street, landmark"
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    City
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    State
                  </label>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    PIN Code
                  </label>
                  <input
                    required
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm tabular-nums focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    Order Notes (Optional)
                  </label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Gift wrap or delivery note"
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.14em]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={!canAdvanceStep2}
                  onClick={() => setStep(3)}
                  className="px-8 py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] disabled:opacity-40"
                >
                  Continue to Payment
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="border border-[#E9DED2] p-6 sm:p-8 space-y-6">
              <h2 className="font-display font-bold text-2xl text-[#3E2723]">Select Payment Method</h2>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-4 p-5 border cursor-pointer transition-colors ${
                    paymentMethod === 'COD' ? 'border-[#3E2723] bg-[#FAF8F5]' : 'border-[#E9DED2]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-[#3E2723]"
                  />
                  <div className="space-y-1">
                    <p className="font-extrabold text-sm text-[#3E2723] flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#795548]" />
                      Cash on Delivery (COD)
                    </p>
                    <p className="text-xs font-medium text-[#795548]">
                      Pay securely in cash or UPI upon delivery of your WAO WOMAN parcel.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-4 p-5 border cursor-pointer transition-colors ${
                    paymentMethod === 'RAZORPAY' ? 'border-[#3E2723] bg-[#FAF8F5]' : 'border-[#E9DED2]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'RAZORPAY'}
                    onChange={() => setPaymentMethod('RAZORPAY')}
                    className="mt-1 accent-[#3E2723]"
                  />
                  <div className="space-y-1">
                    <p className="font-extrabold text-sm text-[#3E2723] flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#795548]" />
                      Razorpay Online Payment (UPI, Card, NetBanking)
                    </p>
                    <p className="text-xs font-medium text-[#795548]">
                      {razorpayConfigured
                        ? 'Payments are cryptographically verified on our server.'
                        : 'Online payment requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to be configured on the server. Choose COD to order immediately.'}
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap gap-3 items-center pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3.5 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.14em]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={placing || !canAdvanceStep1 || !canAdvanceStep2}
                  onClick={() => void handlePlaceOrder()}
                  className="px-8 py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-[#4A3028] disabled:opacity-50"
                >
                  {placing ? 'Processing...' : `Place Order · ${formatINR(cart.totalAmount)}`}
                </button>
              </div>
              <p className="flex items-center gap-2 text-xs font-semibold text-[#795548]">
                <ShieldCheck className="w-4 h-4 text-[#3E2723]" />
                All order prices and coupons are validated directly on the server.
              </p>
            </section>
          )}
        </div>

        <aside className="lg:col-span-5 bg-[#FAF8F5] border border-[#E9DED2] p-6 sm:p-8 h-fit space-y-5">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Order Summary</h2>
          <div className="divide-y divide-[#E9DED2] max-h-72 overflow-y-auto">
            {cart.items.map((item) => (
              <div key={item.id} className="py-3 flex justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-[#29231F]">{item.title}</p>
                  <p className="text-xs font-semibold text-[#795548]">
                    {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-extrabold text-[#3E2723] tabular-nums shrink-0">
                  {formatINR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Coupon code (optional)"
              className="w-full bg-white border border-[#E9DED2] px-3.5 py-2.5 text-xs font-bold uppercase focus:outline-none focus:border-[#3E2723]"
            />
          </div>

          <div className="space-y-2.5 text-sm font-semibold text-[#4A3028] pt-4 border-t border-[#E9DED2] tabular-nums">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-bold text-[#29231F]">{formatINR(cart.subtotal)}</span>
            </div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-[#3E2723]">
                <span>Discount</span>
                <span>−{formatINR(cart.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{cart.shippingFee === 0 ? 'Complimentary' : formatINR(cart.shippingFee)}</span>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-[#3E2723] pt-3 border-t border-[#E9DED2]">
              <span>Order Total</span>
              <span>{formatINR(cart.totalAmount)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
