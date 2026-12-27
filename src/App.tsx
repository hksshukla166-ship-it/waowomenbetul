import { CartDrawer } from './components/CartDrawer.tsx';
import { FloatingWhatsApp } from './components/FloatingWhatsApp.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { AboutPage, ContactPage, PolicyPage } from './pages/BrandPages.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { OrderTrackingPage } from './pages/OrderTrackingPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';

function RouterView() {
  const { route } = useStore();
  const pathname = route.split('?')[0].replace(/\/+$/, '') || '/';

  if (pathname === '/') return <HomePage />;
  if (pathname === '/shop') return <ShopPage />;
  if (pathname.startsWith('/category/')) {
    return <ShopPage initialCategory={pathname.slice('/category/'.length)} />;
  }
  if (pathname.startsWith('/product/')) {
    return <ProductDetailPage slug={pathname.slice('/product/'.length)} />;
  }
  if (pathname === '/cart') return <CartPage />;
  if (pathname === '/checkout') return <CheckoutPage />;
  if (pathname === '/login') return <LoginPage />;
  if (pathname === '/register') return <RegisterPage />;
  if (pathname === '/account') return <AccountPage initialTab="orders" />;
  if (pathname === '/orders') return <AccountPage initialTab="orders" />;
  if (pathname === '/track-order') return <OrderTrackingPage />;
  if (pathname === '/wishlist') return <WishlistPage />;
  if (pathname === '/about') return <AboutPage />;
  if (pathname === '/contact') return <ContactPage />;
  if (pathname === '/privacy-policy') return <PolicyPage kind="privacy" />;
  if (pathname === '/terms') return <PolicyPage kind="terms" />;
  if (pathname === '/shipping-policy') return <PolicyPage kind="shipping" />;
  if (pathname === '/returns-policy') return <PolicyPage kind="returns" />;
  if (pathname === '/admin') return <AdminDashboard />;
  return <HomePage />;
}

export default function App() {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-white text-[#29231F]">
        <Navbar />
        <main className="flex-1">
          <RouterView />
        </main>
        <Footer />
        <CartDrawer />
        <FloatingWhatsApp />
      </div>
    </StoreProvider>
  );
}
