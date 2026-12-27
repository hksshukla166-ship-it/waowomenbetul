import { Clock, MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';

const ATELIER_IMG = '/src/assets/images/brand_story_atelier_1798346757802.jpg';

export function AboutPage() {
  const { settings, navigate } = useStore();
  return (
    <div className="bg-white">
      <section className="bg-[#FAF8F5] border-b border-[#E9DED2] py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#795548]">
              About {settings.businessName}
            </p>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-[#3E2723] leading-[1.06]">
              FASHION IS AN ATTITUDE. MAKE IT YOURS.
            </h1>
            <p className="text-base leading-relaxed text-[#4A3028] font-medium">
              At WAO WOMAN, we believe every woman deserves to feel beautiful, confident and extraordinary. Our fashion brings elegance, individuality and style together.
            </p>
            <p className="text-base font-bold italic text-[#795548]">
              “{settings.tagline}”
            </p>
            <div className="flex items-center gap-3 pt-2 text-sm font-bold text-[#3E2723]">
              <Star className="w-5 h-5 fill-[#C6A477] text-[#C6A477]" />
              <span>{settings.googleRating.toFixed(1)} / 5.0 Google Rating · {settings.googleReviewCount} Reviews</span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-8 py-4 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em]"
              >
                Explore the Collection
              </button>
            </div>
          </div>
          <div className="aspect-[4/3] overflow-hidden bg-[#E9DED2]">
            <SafeImage src={ATELIER_IMG} alt="WAO WOMAN BETUL interior" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-3 border-t-2 border-[#3E2723] pt-6">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Curated Craft</h2>
          <p className="text-sm leading-relaxed text-[#4A3028]">
            Every kurti, saree, co-ord set, and contemporary dress is selected for flattering tailoring, rich textile feel, and timeless neutral-to-festive palettes.
          </p>
        </div>
        <div className="space-y-3 border-t-2 border-[#3E2723] pt-6">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Betul Destination</h2>
          <p className="text-sm leading-relaxed text-[#4A3028]">
            Located {settings.address} We welcome shoppers across Betul and ship carefully packed parcels nationwide.
          </p>
        </div>
        <div className="space-y-3 border-t-2 border-[#3E2723] pt-6">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">Personal Styling</h2>
          <p className="text-sm leading-relaxed text-[#4A3028]">
            Need help choosing a festive ensemble or checking your exact size? Call or message us on WhatsApp directly for styling guidance.
          </p>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello WAO WOMAN! I would like to know more about your latest collection.',
  )}`;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-12">
      <div className="max-w-2xl space-y-4">
        <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#795548]">Visit or Reach Us</p>
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[#3E2723]">
          Contact {settings.businessName}
        </h1>
        <p className="text-base font-medium text-[#4A3028]">
          {settings.tagline}. Reach out by phone, WhatsApp, or visit our boutique in {settings.locationShort}.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 space-y-3">
          <MapPin className="w-6 h-6 text-[#3E2723]" />
          <h2 className="font-display font-bold text-xl text-[#3E2723]">Store Address</h2>
          <p className="text-sm leading-relaxed text-[#4A3028] font-medium">{settings.address}</p>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 space-y-3">
          <Phone className="w-6 h-6 text-[#3E2723]" />
          <h2 className="font-display font-bold text-xl text-[#3E2723]">Phone &amp; WhatsApp</h2>
          <a
            href={`tel:${settings.contactPhone}`}
            className="block text-base font-extrabold text-[#3E2723] hover:text-[#795548] tabular-nums"
          >
            +91 {settings.contactPhone}
          </a>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href={`tel:${settings.contactPhone}`}
              className="px-4 py-2.5 bg-[#3E2723] text-white text-[11px] font-bold uppercase tracking-[0.14em]"
            >
              Call Now
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#3E2723] text-[#3E2723] text-[11px] font-bold uppercase tracking-[0.14em]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 space-y-3">
          <Clock className="w-6 h-6 text-[#3E2723]" />
          <h2 className="font-display font-bold text-xl text-[#3E2723]">Store Hours</h2>
          <p className="text-sm font-bold text-[#3E2723]">{settings.businessHours}</p>
          <p className="text-xs font-medium text-[#795548]">
            For exact daily opening timings before visiting, please call or message us on WhatsApp.
          </p>
        </div>
      </div>

      <div className="border border-[#E9DED2] p-8 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="font-display font-bold text-2xl text-[#3E2723]">
            Google Rating: {settings.googleRating.toFixed(1)} / 5.0
          </h2>
          <p className="text-sm text-[#795548] font-medium">
            Based on {settings.googleReviewCount} Google Reviews for {settings.businessName}.
          </p>
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="px-7 py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] text-center whitespace-nowrap"
        >
          Message Us on WhatsApp
        </a>
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' | 'shipping' | 'returns' }) {
  const { settings } = useStore();
  const content: Record<typeof kind, { title: string; sections: { heading: string; body: string }[] }> = {
    privacy: {
      title: 'Privacy Policy',
      sections: [
        {
          heading: 'Information We Collect',
          body: `When you place an order or create an account with ${settings.businessName}, we collect your name, mobile number, email address, and delivery address solely to fulfill your purchase and provide order support.`,
        },
        {
          heading: 'Security & Storage',
          body: 'Passwords are encrypted using salted cryptographic hashing. We never sell or share your personal details with third-party marketers.',
        },
        {
          heading: 'Contact for Privacy Questions',
          body: `Call +91 ${settings.contactPhone} or visit us at ${settings.address}`,
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      sections: [
        {
          heading: 'Orders & Pricing',
          body: 'All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Demo catalog items are displayed as sample listings until live boutique inventory is finalized.',
        },
        {
          heading: 'Payment Verification',
          body: 'We support Cash on Delivery (COD) and server-verified Razorpay online payments. Orders are processed only after confirmation.',
        },
        {
          heading: 'Store Hours & Jurisdiction',
          body: `${settings.businessName} operates in ${settings.locationShort}, Madhya Pradesh 460001 (${settings.businessHours}).`,
        },
      ],
    },
    shipping: {
      title: 'Shipping Policy',
      sections: [
        {
          heading: 'Dispatch & Timelines',
          body: 'Orders are prepared from Kothi Bazar, Betul. Local Betul deliveries typically arrive within 1–2 business days; Madhya Pradesh within 2–4 business days; other Indian states within 4–7 business days.',
        },
        {
          heading: 'Shipping Charges',
          body: `Orders of ₹${settings.freeShippingAbove.toLocaleString('en-IN')} and above qualify for complimentary shipping. Standard shipping below this threshold is ₹${settings.flatShippingFee}.`,
        },
      ],
    },
    returns: {
      title: 'Return & Refund Policy',
      sections: [
        {
          heading: '7-Day Exchange Window',
          body: 'Unworn garments with original tags and invoice may be requested for size exchange within 7 days of delivery by contacting our store on phone or WhatsApp.',
        },
        {
          heading: 'Refunds',
          body: 'Once inspected and approved, prepaid refunds are processed to the original payment method within 5–7 business days. For COD orders, store credit or bank transfer guidance is provided directly.',
        },
        {
          heading: 'Assistance',
          body: `Reach us at +91 ${settings.contactPhone} or WhatsApp for quick exchange support.`,
        },
      ],
    },
  };

  const doc = content[kind];
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 lg:py-24 space-y-10 min-h-[70vh]">
      <div className="space-y-3 border-b border-[#E9DED2] pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">{settings.businessName}</p>
        <h1 className="font-display font-extrabold text-4xl text-[#3E2723]">{doc.title}</h1>
      </div>
      <div className="space-y-8">
        {doc.sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-display font-bold text-2xl text-[#3E2723]">{s.heading}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A3028] font-medium">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
