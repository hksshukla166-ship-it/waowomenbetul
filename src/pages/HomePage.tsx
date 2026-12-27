import { useEffect, useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { Product, Review } from '../shared/types.ts';

const HERO_FALLBACK = '/src/assets/images/hero_editorial_fashion_1798346753569.jpg';
const ATELIER_IMG = '/src/assets/images/brand_story_atelier_1798346757802.jpg';

const GALLERY_ITEMS = [
  {
    src: '/src/assets/images/hero_editorial_fashion_1798346753569.jpg',
    caption: 'Festive Couture',
    slug: 'ethnic-wear',
  },
  {
    src: '/src/assets/images/category_kurtis_ethnic_1798346756398.jpg',
    caption: 'Tailored Kurtis',
    slug: 'kurtis',
  },
  {
    src: '/src/assets/images/category_sarees_luxury_1798346757297.jpg',
    caption: 'Woven Sarees',
    slug: 'sarees',
  },
  {
    src: '/src/assets/images/category_coord_sets_1798346758847.jpg',
    caption: 'Silk Co-ord Sets',
    slug: 'co-ord-sets',
  },
  {
    src: '/src/assets/images/category_dresses_western_1798346755147.jpg',
    caption: 'Day Dresses',
    slug: 'dresses',
  },
  {
    src: '/src/assets/images/brand_story_atelier_1798346757802.jpg',
    caption: 'Betul Atelier',
    slug: 'new-arrivals',
  },
];

export function HomePage() {
  const { settings, categories, banners, navigate, notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const hero = banners[0] ?? {
    headline: 'BE BOLD. BE BEAUTIFUL. BE YOU.',
    subtext: 'Discover a world of elegance, confidence and timeless women’s fashion with WAO WOMAN.',
    ctaLabel: 'SHOP COLLECTION',
    ctaLink: '/shop',
    imageUrl: HERO_FALLBACK,
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ products: Product[] }>('/api/products'),
      apiRequest<{ reviews: Review[] }>('/api/reviews'),
    ])
      .then(([prodRes, revRes]) => {
        if (!active) return;
        setProducts(prodRes.products);
        setReviews(revRes.reviews);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const trending = products.filter((p) => p.isFeatured).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          author: reviewAuthor,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      notify(res.message);
      setReviewAuthor('');
      setReviewComment('');
      setReviewRating(5);
      setReviewFormOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      notify(res.message);
      setNewsletterEmail('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Subscription failed.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="bg-white">
      {/* HERO SECTION */}
      <section className="relative min-h-[76vh] lg:min-h-[84vh] w-full flex items-end lg:items-center overflow-hidden bg-[#3E2723]">
        <SafeImage
          src={hero.imageUrl}
          alt="WAO WOMAN BETUL editorial campaign"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-[72%_20%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#29231F]/88 via-[#29231F]/55 to-[#29231F]/15 lg:from-[#29231F]/82 lg:via-[#29231F]/42 lg:to-transparent"
        />
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
          <div className="max-w-2xl text-white space-y-6 animate-soft-reveal">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#C6A477]">
              {settings.locationShort} · Women’s Luxury Fashion
            </p>
            <h1 className="font-display font-extrabold text-[clamp(2.5rem,5.4vw,4.75rem)] leading-[1.04] tracking-[0.02em] text-balance">
              {hero.headline}
            </h1>
            <p className="text-base sm:text-lg font-medium leading-relaxed text-[#FAF8F5]/92 max-w-xl">
              {hero.subtext}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate(hero.ctaLink || '/shop')}
                className="px-8 py-4 bg-white text-[#3E2723] text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-[#C6A477] hover:text-[#29231F] transition-colors whitespace-nowrap"
              >
                {hero.ctaLabel || 'SHOP COLLECTION'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/category/new-arrivals')}
                className="px-8 py-4 border-2 border-white text-white text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-white hover:text-[#3E2723] transition-colors whitespace-nowrap"
              >
                EXPLORE NOW
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SHOP BY CATEGORY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548] mb-2">
              Curated Wardrobe
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
              Shop By Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#3E2723] hover:text-[#795548] border-b-2 border-[#3E2723] pb-1 w-fit"
          >
            View All Styles
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="group relative aspect-[3/4] overflow-hidden bg-[#FAF8F5] text-left focus-visible:outline-2 focus-visible:outline-[#3E2723]"
            >
              <SafeImage
                src={cat.imageUrl}
                alt={cat.name}
                fallbackTitle={cat.name}
                className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                  idx % 2 === 0 ? 'object-top' : 'object-center'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#29231F]/80 via-[#29231F]/18 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 text-white">
                <h3 className="font-display font-bold text-lg sm:text-2xl leading-tight">
                  {cat.name}
                </h3>
                <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#E9DED2] group-hover:text-[#C6A477] transition-colors">
                  Explore <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* TRENDING NOW */}
      <section className="bg-[#FAF8F5] py-16 lg:py-24 border-y border-[#E9DED2]/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548] mb-2">
                Featured Collection
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
                Trending Now
              </h2>
            </div>
            <p className="text-xs font-semibold text-[#795548]">
              Sample showcase items labeled Demo until final store inventory sync.
            </p>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="aspect-[3/4] bg-[#E9DED2]/50 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trending.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548] mb-2">
              Just Landed
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
              New Arrivals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/category/new-arrivals')}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#3E2723] hover:text-[#795548] border-b-2 border-[#3E2723] pb-1 w-fit"
          >
            Shop New In
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* BRAND STORY */}
      <section className="bg-[#FAF8F5] border-y border-[#E9DED2]/70">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="relative min-h-[380px] lg:min-h-[540px] overflow-hidden">
            <SafeImage
              src={ATELIER_IMG}
              alt="WAO WOMAN BETUL luxury boutique interior"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="px-6 sm:px-12 lg:px-20 py-16 lg:py-24 flex flex-col justify-center space-y-6">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#795548]">
              Our Philosophy · {settings.locationShort}
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.08] text-[#3E2723] text-balance">
              FASHION IS AN ATTITUDE. MAKE IT YOURS.
            </h2>
            <p className="text-base leading-relaxed text-[#4A3028] font-medium max-w-lg">
              At WAO WOMAN, we believe every woman deserves to feel beautiful, confident and extraordinary. Our fashion brings elegance, individuality and style together.
            </p>
            <p className="text-sm font-bold italic text-[#795548]">
              “{settings.tagline}”
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="px-8 py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-[#4A3028] transition-colors"
              >
                DISCOVER OUR STORY
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548] mb-2">
              Signature Pieces
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
              Best Sellers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop?sort=popular')}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#3E2723] hover:text-[#795548] border-b-2 border-[#3E2723] pb-1 w-fit"
          >
            View All Favorites
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* CUSTOMER REVIEWS (VERIFIED ONLY — NO FABRICATED NAMES) */}
      <section className="bg-[#FAF8F5] border-y border-[#E9DED2]/70 py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#E9DED2]">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">
                Verified Google Business Standing
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
                Customer Reviews
              </h2>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div className="flex items-center gap-1 text-[#C6A477]" aria-label="5 out of 5 stars">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-5 h-5 fill-[#C6A477] text-[#C6A477]" />
                  ))}
                </div>
                <span className="text-lg font-extrabold text-[#3E2723] tabular-nums">
                  {settings.googleRating.toFixed(1)} / 5.0
                </span>
                <span className="text-sm font-bold text-[#795548]">
                  · {settings.googleReviewCount} Google Reviews
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReviewFormOpen((v) => !v)}
              className="px-7 py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#4A3028] transition-colors w-fit"
            >
              {reviewFormOpen ? 'Close Review Form' : 'Write a Review'}
            </button>
          </div>

          {reviewFormOpen && (
            <form
              onSubmit={handleReviewSubmit}
              className="mt-8 bg-white border border-[#E9DED2] p-6 sm:p-8 max-w-2xl space-y-5"
            >
              <h3 className="font-display font-bold text-2xl text-[#3E2723]">
                Share Your Experience
              </h3>
              <p className="text-xs font-medium text-[#795548]">
                Reviews are moderated in the Admin Dashboard before appearing publicly so only verified feedback is published.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    Your Name
                  </label>
                  <input
                    required
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                    Rating
                  </label>
                  <div className="flex items-center gap-2 py-2.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewRating(n)}
                        aria-label={`Rate ${n} stars`}
                        className="p-1"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            n <= reviewRating ? 'fill-[#C6A477] text-[#C6A477]' : 'text-[#E9DED2]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
                  Your Review
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Tell other shoppers about the fit, fabric, and boutique experience..."
                  className="w-full border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="px-7 py-3 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] disabled:opacity-60"
              >
                {submittingReview ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </form>
          )}

          {reviews.length === 0 ? (
            <div className="mt-10 bg-white border border-[#E9DED2] p-10 text-center max-w-2xl mx-auto">
              <p className="font-display font-bold text-2xl text-[#3E2723] mb-3">
                Rated {settings.googleRating.toFixed(1)}/5.0 Across {settings.googleReviewCount} Google Reviews
              </p>
              <p className="text-sm text-[#4A3028] leading-relaxed">
                We publish only verified customer feedback submitted directly here or approved via our Admin Dashboard—no placeholder quotes or fabricated names.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((rev) => (
                <article key={rev.id} className="bg-white border border-[#E9DED2] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#C6A477]">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i <= rev.rating ? 'fill-[#C6A477] text-[#C6A477]' : 'text-[#E9DED2]'}`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#795548]">
                      {rev.verified ? 'Verified' : 'Approved'}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#29231F] font-medium">“{rev.comment}”</p>
                  <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#3E2723]">
                    {rev.author}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* EDITORIAL INSTAGRAM-INSPIRED GALLERY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">
            Lookbook Inspiration
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
            Styled by WAO WOMAN
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {GALLERY_ITEMS.map((item) => (
            <button
              key={item.caption}
              type="button"
              onClick={() => navigate(`/category/${item.slug}`)}
              className="group relative aspect-[3/4] overflow-hidden bg-[#FAF8F5]"
            >
              <SafeImage
                src={item.src}
                alt={item.caption}
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#29231F]/0 group-hover:bg-[#29231F]/55 transition-colors flex items-end p-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.caption}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="bg-[#FAF8F5] border-t border-[#E9DED2] py-16 lg:py-20">
        <div className="max-w-2xl mx-auto px-4 text-center space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">
            Private Invitations
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#3E2723]">
            GET THE LATEST STYLE UPDATES.
          </h2>
          <p className="text-sm font-medium text-[#4A3028]">
            Receive seasonal lookbooks, new arrival notices, and boutique updates directly from Kothi Bazar, Betul.
          </p>
          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3 pt-2 max-w-lg mx-auto">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 bg-white border border-[#E9DED2] px-4 py-3.5 text-sm font-medium text-[#29231F] focus:outline-none focus:border-[#3E2723]"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="px-8 py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#4A3028] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
