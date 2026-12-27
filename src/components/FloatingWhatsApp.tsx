import { Heart, Home, MessageCircle, ShoppingBag, Store, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function FloatingWhatsApp() {
  const { settings, route, navigate, cart, user, setCartDrawerOpen } = useStore();
  const waText = encodeURIComponent(
    'Hello WAO WOMAN! I would like to know more about your latest collection.',
  );
  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${waText}`;
  const pathname = route.split('?')[0];

  return (
    <>
      {/* Floating WhatsApp CTA across desktop and mobile */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with WAO WOMAN on WhatsApp"
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 inline-flex items-center gap-2 bg-[#3E2723] text-white px-4 py-3 shadow-xl border border-[#C6A477]/60 hover:bg-[#4A3028] transition-all hover:-translate-y-0.5"
      >
        <MessageCircle className="w-5 h-5 text-[#C6A477]" />
        <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-[0.14em]">
          WhatsApp
        </span>
      </a>

      {/* Fixed bottom mobile shopping navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white border-t border-[#E9DED2] h-14 px-2 grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase ${
            pathname === '/' ? 'text-[#3E2723]' : 'text-[#795548]'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase ${
            pathname.startsWith('/shop') || pathname.startsWith('/category') ? 'text-[#3E2723]' : 'text-[#795548]'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Shop</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/wishlist')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase ${
            pathname === '/wishlist' ? 'text-[#3E2723]' : 'text-[#795548]'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>Saved</span>
        </button>
        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase text-[#795548]"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Bag ({cart.itemCount})</span>
        </button>
        <button
          type="button"
          onClick={() => navigate(user ? (user.role === 'ADMIN' ? '/admin' : '/account') : '/login')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase ${
            pathname === '/account' || pathname === '/login' || pathname === '/admin' ? 'text-[#3E2723]' : 'text-[#795548]'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Account</span>
        </button>
      </nav>
    </>
  );
}
