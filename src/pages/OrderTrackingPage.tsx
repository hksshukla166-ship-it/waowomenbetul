import { useState } from 'react';
import { Package } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR, type Order } from '../shared/types.ts';

const TRACK_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export function OrderTrackingPage() {
  const { route, notify } = useStore();
  const initialOrderNo = new URLSearchParams(route.split('?')[1] || '').get('orderNumber') || '';

  const [orderNumber, setOrderNumber] = useState(initialOrderNo);
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setOrder(null);
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&contact=${encodeURIComponent(contact.trim())}`,
      );
      setOrder(res.order);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to locate order.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const currentStepIdx = order ? TRACK_STEPS.indexOf(order.orderStatus) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 lg:py-20 space-y-10 min-h-[70vh]">
      <div className="text-center space-y-3">
        <Package className="w-10 h-10 mx-auto text-[#C6A477]" />
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#3E2723]">
          Track Your Order
        </h1>
        <p className="text-sm font-medium text-[#795548]">
          Enter your WAO WOMAN order ID and the email or mobile number used at checkout.
        </p>
      </div>

      <form onSubmit={handleTrack} className="bg-[#FAF8F5] border border-[#E9DED2] p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="Order ID (e.g., WW-261226-ABC123)"
            className="bg-white border border-[#E9DED2] px-4 py-3 text-sm font-bold uppercase tabular-nums focus:outline-none focus:border-[#3E2723]"
          />
          <input
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Email or mobile number"
            className="bg-white border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]"
        >
          {busy ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      {order && (
        <div className="border border-[#E9DED2] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap justify-between gap-2 pb-4 border-b border-[#E9DED2] tabular-nums">
            <div>
              <p className="font-extrabold text-xl text-[#3E2723]">{order.orderNumber}</p>
              <p className="text-xs font-semibold text-[#795548]">
                {order.paymentMethod} · Payment: {order.paymentStatus}
              </p>
            </div>
            <div className="text-right">
              <p className="font-extrabold text-xl text-[#3E2723]">{formatINR(order.totalAmount)}</p>
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#3E2723]">{order.orderStatus}</p>
            </div>
          </div>

          {currentStepIdx >= 0 && (
            <div className="grid grid-cols-5 gap-2">
              {TRACK_STEPS.map((st, idx) => (
                <div key={st} className="space-y-2">
                  <div className={`h-2 ${idx <= currentStepIdx ? 'bg-[#3E2723]' : 'bg-[#E9DED2]'}`} />
                  <p className={`text-[10px] font-bold uppercase ${idx <= currentStepIdx ? 'text-[#3E2723]' : 'text-[#795548]/60'}`}>
                    {st}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 text-sm text-[#4A3028]">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>{item.productTitle} ({item.size}, {item.color}) × {item.quantity}</span>
                <span className="font-bold tabular-nums">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
