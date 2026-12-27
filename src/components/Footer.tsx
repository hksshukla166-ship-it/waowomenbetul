import { Instagram, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { safeExternalUrl } from '../shared/types.ts';

export function Footer() {
  const { settings, categories, navigate } = useStore();
  const safeIg = safeExternalUrl(settings.instagramUrl);

  return (
    <footer className="bg-[#3E2723] text-white pb-20 md:pb-0">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          <div className="space-y-4">
            <h2 className="font-display font-extrabold text-2xl tracking-[0.08em] uppercase text-white">
              WAO WOMAN
            </h2>
            <p className="text-sm leading-relaxed text-[#E9DED2] font-medium">
              {settings.tagline}. Timeless elegance, bold silhouettes, and contemporary women’s fashion curated in {settings.locationShort}.
            </p>
            <div className="pt-2 space-y-2 text-xs text-[#E9DED2] font-semibold">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C6A477] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <a
                href={`tel:${settings.contactPhone}`}
                className="flex items-center gap-2.5 hover:text-[#C6A477] transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#C6A477] shrink-0" />
                <span>+91 {settings.contactPhone}</span>
              </a>
              <p className="text-[#C6A477]">{settings.businessHours}</p>
            </div>
            {safeIg && (
              <a
                href={safeIg}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white border border-[#C6A477]/60 px-4 py-2 hover:bg-[#C6A477] hover:text-[#3E2723] transition-colors"
              >
                <Instagram className="w-4 h-4" />
                Instagram
              </a>
            )}
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#C6A477] mb-5">
              Shop Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF8F5]/90 font-medium">
              {categories.slice(0, 7).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/category/${c.slug}`)}
                    className="hover:text-[#C6A477] transition-colors"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#C6A477] mb-5">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF8F5]/90 font-medium">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-[#C6A477] transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#C6A477] transition-colors">
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/track-order')} className="hover:text-[#C6A477] transition-colors">
                  Track Your Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account')} className="hover:text-[#C6A477] transition-colors">
                  My Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/admin')} className="hover:text-[#C6A477] transition-colors">
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#C6A477] mb-5">
              Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF8F5]/90 font-medium">
              <li>
                <button type="button" onClick={() => navigate('/privacy-policy')} className="hover:text-[#C6A477] transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/terms')} className="hover:text-[#C6A477] transition-colors">
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/shipping-policy')} className="hover:text-[#C6A477] transition-colors">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/returns-policy')} className="hover:text-[#C6A477] transition-colors">
                  Return &amp; Refund Policy
                </button>
              </li>
            </ul>
            <div className="mt-6 pt-5 border-t border-white/15 text-xs text-[#E9DED2] space-y-1">
              <p className="font-bold text-white">Google Rating: {settings.googleRating.toFixed(1)} / 5.0</p>
              <p>{settings.googleReviewCount} Verified Google Reviews</p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E9DED2]/85 font-semibold">
          <p>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</p>
          <p>{settings.locationShort}, Madhya Pradesh 460001</p>
        </div>
      </div>
    </footer>
  );
}
