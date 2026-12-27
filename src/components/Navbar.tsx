import { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function Navbar() {
  const {
    settings,
    categories,
    cart,
    wishlistIds,
    user,
    route,
    navigate,
    setCartDrawerOpen,
    searchOpen,
    setSearchOpen,
  } = useStore();
  const [bannerIdx, setBannerIdx] = useState(0);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);

  const messages = settings.announcements.length
    ? settings.announcements
    : [
        'Discover Your Perfect Style.',
        'New Collection Now Available.',
        'Upgrade Your Wardrobe with WAO WOMAN.',
      ];

  useEffect(() => {
    if (messages.length <= 1) return;
    const timer = window.setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % messages.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [messages.length]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
  };

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'New Arrivals', path: '/category/new-arrivals' },
    { label: 'About Us', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const pathname = route.split('?')[0];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E9DED2]">
      {/* Slim rotating announcement bar */}
      {!bannerDismissed && (
        <div className="bg-[#3E2723] text-white h-8 px-4 flex items-center justify-center relative text-[11px] font-bold uppercase tracking-[0.14em]">
          <span className="truncate max-w-[85vw]">{messages[bannerIdx % messages.length]}</span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Primary single-row sticky navigation */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 -ml-2 text-[#29231F] hover:text-[#795548]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display font-extrabold text-xl sm:text-2xl tracking-[0.08em] text-[#3E2723] whitespace-nowrap shrink-0 uppercase"
          >
            WAO WOMAN
          </button>
        </div>

        <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-[12px] font-bold uppercase tracking-[0.12em] text-[#29231F]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              pathname === '/' ? 'border-[#3E2723] text-[#3E2723]' : 'border-transparent hover:border-[#C6A477] hover:text-[#795548]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              pathname === '/shop' ? 'border-[#3E2723] text-[#3E2723]' : 'border-transparent hover:border-[#C6A477] hover:text-[#795548]'
            }`}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => navigate('/category/new-arrivals')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              pathname === '/category/new-arrivals' ? 'border-[#3E2723] text-[#3E2723]' : 'border-transparent hover:border-[#C6A477] hover:text-[#795548]'
            }`}
          >
            New Arrivals
          </button>

          <div
            className="relative"
            onMouseEnter={() => setCatDropdownOpen(true)}
            onMouseLeave={() => setCatDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                pathname.startsWith('/category/') && pathname !== '/category/new-arrivals'
                  ? 'border-[#3E2723] text-[#3E2723]'
                  : 'border-transparent hover:border-[#C6A477] hover:text-[#795548]'
              }`}
            >
              Categories
            </button>
            {catDropdownOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-56 z-50">
                <div className="bg-white border border-[#E9DED2] shadow-xl py-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCatDropdownOpen(false);
                        navigate(`/category/${cat.slug}`);
                      }}
                      className="w-full text-left px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#29231F] hover:bg-[#FAF8F5] hover:text-[#3E2723] flex items-center justify-between"
                    >
                      <span>{cat.name}</span>
                      <span className="text-[#795548] tabular-nums">{cat.productCount ?? ''}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/about')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              pathname === '/about' ? 'border-[#3E2723] text-[#3E2723]' : 'border-transparent hover:border-[#C6A477] hover:text-[#795548]'
            }`}
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              pathname === '/contact' ? 'border-[#3E2723] text-[#3E2723]' : 'border-transparent hover:border-[#C6A477] hover:text-[#795548]'
            }`}
          >
            Contact
          </button>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Search collection"
            className="w-10 h-10 flex items-center justify-center text-[#29231F] hover:text-[#3E2723] hover:bg-[#FAF8F5] transition-colors"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate(user ? (user.role === 'ADMIN' ? '/admin' : '/account') : '/login')}
            aria-label="Account"
            className="w-10 h-10 flex items-center justify-center text-[#29231F] hover:text-[#3E2723] hover:bg-[#FAF8F5] transition-colors"
          >
            <User className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label="Wishlist"
            className="relative w-10 h-10 flex items-center justify-center text-[#29231F] hover:text-[#3E2723] hover:bg-[#FAF8F5] transition-colors"
          >
            <Heart className="w-5 h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#C6A477] text-[#29231F] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Shopping bag"
            className="relative w-10 h-10 flex items-center justify-center text-[#3E2723] hover:bg-[#FAF8F5] transition-colors"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#3E2723] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
              {cart.itemCount}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Search Drawer */}
      {searchOpen && (
        <div className="border-t border-[#E9DED2] bg-[#FAF8F5] px-4 py-4">
          <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search kurtis, sarees, dresses, co-ord sets..."
              autoFocus
              className="flex-1 bg-white border border-[#E9DED2] px-4 py-3 text-sm font-medium text-[#29231F] focus:outline-none focus:border-[#3E2723]"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#4A3028] transition-colors whitespace-nowrap"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="px-3 text-[#4A3028] hover:text-[#3E2723]"
            >
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-[#29231F]/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-[min(86vw,340px)] h-full bg-white flex flex-col shadow-2xl overflow-y-auto">
            <div className="px-6 py-5 border-b border-[#E9DED2] flex items-center justify-between">
              <span className="font-display font-extrabold text-xl tracking-[0.08em] text-[#3E2723]">WAO WOMAN</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-[#29231F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col py-4 px-6 gap-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    navigate(item.path);
                    setMobileMenuOpen(false);
                  }}
                  className="py-3 text-left text-sm font-bold uppercase tracking-[0.12em] text-[#29231F] border-b border-[#E9DED2]/50 hover:text-[#795548]"
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-5 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#795548]">
                Shop Categories
              </div>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    navigate(`/category/${cat.slug}`);
                    setMobileMenuOpen(false);
                  }}
                  className="py-2.5 text-left text-sm font-semibold text-[#4A3028] hover:text-[#3E2723]"
                >
                  {cat.name}
                </button>
              ))}
              <div className="pt-6 border-t border-[#E9DED2] mt-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    navigate(user ? '/account' : '/login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-3 bg-[#3E2723] text-white text-xs font-bold uppercase tracking-[0.14em]"
                >
                  {user ? 'My Account' : 'Sign In / Register'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/track-order');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-3 border border-[#3E2723] text-[#3E2723] text-xs font-bold uppercase tracking-[0.14em]"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/admin');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#795548]"
                >
                  Admin Dashboard
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
