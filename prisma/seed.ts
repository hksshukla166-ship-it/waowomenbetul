/**
 * Prisma MySQL seed reference script for WAO WOMAN BETUL.
 * Run against a MySQL database after `npx prisma migrate deploy` with:
 *   npx tsx prisma/seed.ts
 *
 * NOTE: Sample products are clearly flagged with `isDemo: true`.
 * No fabricated customer reviews, orders, or sales stats are seeded.
 */

export const seedBusinessSettings = {
  id: 1,
  businessName: 'WAO WOMAN BETUL',
  businessType: "Women's Clothing Store",
  tagline: 'Wow woman betul Har dress me wao feel',
  contactPhone: '7773855295',
  whatsappNumber: '917773855295',
  address: 'Near Ganesh Mandir, Kothi Bazar, Betul, Madhya Pradesh 460001, India.',
  locationShort: 'Kothi Bazar, Betul',
  businessHours: 'Monday – Saturday (Sunday: Closed)',
  supportEmail: null,
  instagramUrl: null,
  googleRating: 5.0,
  googleReviewCount: 4,
  freeShippingAbove: 1999,
  flatShippingFee: 99,
  announcementsJson: JSON.stringify([
    'Discover Your Perfect Style.',
    'New Collection Now Available.',
    'Upgrade Your Wardrobe with WAO WOMAN.',
  ]),
};

export const seedCategories = [
  { name: 'Kurtis', slug: 'kurtis', description: 'Tailored cotton-silk and embroidered festive kurtis.' },
  { name: 'Dresses', slug: 'dresses', description: 'Contemporary midi, wrap, and occasion dresses.' },
  { name: 'Western Wear', slug: 'western-wear', description: 'Refined silhouettes crafted for modern wardrobes.' },
  { name: 'Ethnic Wear', slug: 'ethnic-wear', description: 'Timeless Indian festive sets with artisanal craft.' },
  { name: 'Tops', slug: 'tops', description: 'Effortless day-to-evening blouses and structured tops.' },
  { name: 'Co-ord Sets', slug: 'co-ord-sets', description: 'Polished two-piece sets in rich silk and linen blends.' },
  { name: 'Sarees', slug: 'sarees', description: 'Handpicked woven silk and zari-border sarees.' },
  { name: 'New Arrivals', slug: 'new-arrivals', description: 'Fresh seasonal drops from our Betul boutique.' },
];
