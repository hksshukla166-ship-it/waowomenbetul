import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'wao-woman.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const HERO_IMG = '/src/assets/images/hero_editorial_fashion_1798346753569.jpg';
const KURTI_IMG = '/src/assets/images/category_kurtis_ethnic_1798346756398.jpg';
const SAREE_IMG = '/src/assets/images/category_sarees_luxury_1798346757297.jpg';
const DRESS_IMG = '/src/assets/images/category_dresses_western_1798346755147.jpg';
const COORD_IMG = '/src/assets/images/category_coord_sets_1798346758847.jpg';
const ATELIER_IMG = '/src/assets/images/brand_story_atelier_1798346757802.jpg';

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK(role IN ('CUSTOMER', 'ADMIN')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      fabric TEXT NOT NULL DEFAULT '',
      care_instructions TEXT NOT NULL DEFAULT '',
      category_id INTEGER NOT NULL,
      mrp INTEGER NOT NULL,
      selling_price INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      sizes_json TEXT NOT NULL,
      colors_json TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      stock INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      session_key TEXT,
      product_id INTEGER NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      session_key TEXT,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recently_viewed (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      session_key TEXT,
      product_id INTEGER NOT NULL,
      viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('PERCENT', 'FIXED')),
      discount_value INTEGER NOT NULL,
      min_order_value INTEGER NOT NULL DEFAULT 0,
      max_discount INTEGER,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      coupon_code TEXT,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('RAZORPAY', 'COD')),
      payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
      order_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(order_status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED')),
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_title TEXT NOT NULL,
      product_image TEXT NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      user_id INTEGER,
      author TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED')),
      verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      headline TEXT NOT NULL,
      subtext TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_link TEXT NOT NULL,
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      business_name TEXT NOT NULL,
      business_type TEXT NOT NULL,
      tagline TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      address TEXT NOT NULL,
      location_short TEXT NOT NULL,
      business_hours TEXT NOT NULL,
      support_email TEXT,
      instagram_url TEXT,
      google_rating REAL NOT NULL DEFAULT 5.0,
      google_review_count INTEGER NOT NULL DEFAULT 4,
      free_shipping_above INTEGER NOT NULL DEFAULT 1999,
      flat_shipping_fee INTEGER NOT NULL DEFAULT 99,
      announcements_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_cart_session ON cart_items(session_key);
    CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);
  `);

  seedStoreSettings();
  seedBanners();
  seedCategoriesAndDemoProducts();
}

function seedStoreSettings() {
  const existing = db.prepare('SELECT id FROM store_settings WHERE id = 1').get();
  if (!existing) {
    db.prepare(`
      INSERT INTO store_settings (
        id, business_name, business_type, tagline, contact_phone, whatsapp_number,
        address, location_short, business_hours, support_email, instagram_url,
        google_rating, google_review_count, free_shipping_above, flat_shipping_fee,
        announcements_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'WAO WOMAN BETUL',
      "Women's Clothing Store",
      'Wow woman betul Har dress me wao feel',
      '7773855295',
      '917773855295',
      'Near Ganesh Mandir, Kothi Bazar, Betul, Madhya Pradesh 460001, India.',
      'Kothi Bazar, Betul',
      'Sunday: Closed',
      null,
      null,
      5.0,
      4,
      1999,
      99,
      JSON.stringify([
        'Discover Your Perfect Style.',
        'New Collection Now Available.',
        'Upgrade Your Wardrobe with WAO WOMAN.',
      ]),
    );
  }
}

function seedBanners() {
  const countRow = db.prepare('SELECT COUNT(*) as c FROM banners').get() as { c: number };
  if (countRow.c === 0) {
    db.prepare(`
      INSERT INTO banners (headline, subtext, cta_label, cta_link, image_url, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      'BE BOLD. BE BEAUTIFUL. BE YOU.',
      'Discover a world of elegance, confidence and timeless women’s fashion with WAO WOMAN.',
      'SHOP COLLECTION',
      '/shop',
      HERO_IMG,
      1,
      1,
    );
  }
}

function seedCategoriesAndDemoProducts() {
  const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number };
  if (catCount.c === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)',
    );
    const categories = [
      ['Kurtis', 'kurtis', 'Tailored silk and cotton-blend kurtis with refined embroidery.', KURTI_IMG, 1],
      ['Dresses', 'dresses', 'Contemporary belted midi, wrap, and occasion silhouettes.', DRESS_IMG, 2],
      ['Western Wear', 'western-wear', 'Modern tailored staples designed for poise and ease.', COORD_IMG, 3],
      ['Ethnic Wear', 'ethnic-wear', 'Signature festive ensembles rooted in Indian craftsmanship.', HERO_IMG, 4],
      ['Tops', 'tops', 'Elevated blouses and structured tops for day-to-evening dressing.', DRESS_IMG, 5],
      ['Co-ord Sets', 'co-ord-sets', 'Effortless matching silk and linen two-piece wardrobes.', COORD_IMG, 6],
      ['Sarees', 'sarees', 'Heirloom-inspired woven silk sarees with antique zari borders.', SAREE_IMG, 7],
      ['New Arrivals', 'new-arrivals', 'Freshly curated pieces arriving in Kothi Bazar, Betul.', ATELIER_IMG, 8],
    ] as const;

    for (const c of categories) {
      insertCat.run(c[0], c[1], c[2], c[3], c[4]);
    }
  }

  const prodCount = db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number };
  if (prodCount.c > 0) return;

  const catRows = db.prepare('SELECT id, slug FROM categories').all() as { id: number; slug: string }[];
  const catMap = new Map(catRows.map((r) => [r.slug, r.id]));

  const demoProducts = [
    {
      sku: 'WW-KRT-001',
      title: 'Ivory Zari Silk Straight Kurti Set',
      slug: 'ivory-zari-silk-straight-kurti-set',
      categorySlug: 'kurtis',
      description:
        'Demo catalog item. Tailored straight-cut ivory silk kurti set accented with fine antique gold threadwork along the neckline, cuffs, and hem, paired with tapered trousers and a soft organza dupatta.',
      fabric: 'Chanderi Silk Blend',
      care: 'Dry clean recommended.',
      mrp: 3999,
      sellingPrice: 2899,
      stock: 18,
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Ivory Cream', hex: '#FAF8F5' },
        { name: 'Warm Beige', hex: '#E9DED2' },
      ],
      images: [KURTI_IMG, ATELIER_IMG],
      isFeatured: 1,
      isNewArrival: 1,
      isBestSeller: 1,
    },
    {
      sku: 'WW-SAR-002',
      title: 'Alabaster & Espresso Woven Zari Saree',
      slug: 'alabaster-espresso-woven-zari-saree',
      categorySlug: 'sarees',
      description:
        'Demo catalog item. Luminous ivory woven silk saree bordered with intricate antique gold zari motifs, styled with a structured chocolate brown silk blouse piece.',
      fabric: 'Banarasi Silk Blend',
      care: 'Dry clean only. Store folded in muslin.',
      mrp: 7499,
      sellingPrice: 5499,
      stock: 12,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Ivory & Espresso', hex: '#3E2723' },
        { name: 'Antique Gold', hex: '#C6A477' },
      ],
      images: [SAREE_IMG, HERO_IMG],
      isFeatured: 1,
      isNewArrival: 0,
      isBestSeller: 1,
    },
    {
      sku: 'WW-CRD-003',
      title: 'Cocoa Silk Tailored Co-ord Set',
      slug: 'cocoa-silk-tailored-co-ord-set',
      categorySlug: 'co-ord-sets',
      description:
        'Demo catalog item. Sculpted sleeveless chocolate brown satin-silk tunic paired with fluid wide-leg trousers. Effortless polish from gallery lunches to evening gatherings.',
      fabric: 'Pure Mulberry Satin Blend',
      care: 'Gentle dry clean.',
      mrp: 4599,
      sellingPrice: 3299,
      stock: 14,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Chocolate Brown', hex: '#4A3028' },
        { name: 'Dark Espresso', hex: '#3E2723' },
      ],
      images: [COORD_IMG, ATELIER_IMG],
      isFeatured: 1,
      isNewArrival: 1,
      isBestSeller: 1,
    },
    {
      sku: 'WW-DRS-004',
      title: 'Sandstone Belted Linen Midi Dress',
      slug: 'sandstone-belted-linen-midi-dress',
      categorySlug: 'dresses',
      description:
        'Demo catalog item. Architectural A-line midi dress crafted in breathable warm-beige European linen with cuffed short sleeves, concealed pockets, and a self-fabric buckled belt.',
      fabric: 'Washed Linen Cotton',
      care: 'Cold gentle wash or dry clean.',
      mrp: 3699,
      sellingPrice: 2599,
      stock: 20,
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Warm Beige', hex: '#C8B097' },
        { name: 'Pure White', hex: '#FFFFFF' },
      ],
      images: [DRESS_IMG, ATELIER_IMG],
      isFeatured: 1,
      isNewArrival: 1,
      isBestSeller: 1,
    },
    {
      sku: 'WW-ETH-005',
      title: 'Royal Ivory & Espresso Festive Lehenga Set',
      slug: 'royal-ivory-espresso-festive-lehenga-set',
      categorySlug: 'ethnic-wear',
      description:
        'Demo catalog item. Statement occasion ensemble combining an espresso velvet-silk embroidered choli with a flared ivory skirt and scalloped zari dupatta.',
      fabric: 'Raw Silk & Organza',
      care: 'Dry clean only.',
      mrp: 12999,
      sellingPrice: 9499,
      stock: 6,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Espresso & Ivory', hex: '#3E2723' },
        { name: 'Light Gold', hex: '#C6A477' },
      ],
      images: [HERO_IMG, SAREE_IMG],
      isFeatured: 1,
      isNewArrival: 1,
      isBestSeller: 0,
    },
    {
      sku: 'WW-KRT-006',
      title: 'Champagne Gold Festive Kurta Ensemble',
      slug: 'champagne-gold-festive-kurta-ensemble',
      categorySlug: 'kurtis',
      description:
        'Demo catalog item. Soft cream straight kurta embellished with tonal gold floral motifs and paired with breathable ankle-length bottoms for daytime celebrations.',
      fabric: 'Tissue Chanderi',
      care: 'Dry clean recommended.',
      mrp: 3299,
      sellingPrice: 2399,
      stock: 16,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Cream White', hex: '#FAF8F5' },
        { name: 'Light Gold', hex: '#C6A477' },
      ],
      images: [KURTI_IMG, HERO_IMG],
      isFeatured: 0,
      isNewArrival: 1,
      isBestSeller: 0,
    },
    {
      sku: 'WW-WST-007',
      title: 'Walnut Relaxed Tailored Lounge Suit',
      slug: 'walnut-relaxed-tailored-lounge-suit',
      categorySlug: 'western-wear',
      description:
        'Demo catalog item. Minimalist two-piece western silhouette with padded-shoulder clean lines and full-length flowing trousers in rich walnut brown.',
      fabric: 'Crepe Silk Blend',
      care: 'Dry clean recommended.',
      mrp: 4299,
      sellingPrice: 3199,
      stock: 11,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Primary Brown', hex: '#795548' },
        { name: 'Chocolate Brown', hex: '#4A3028' },
      ],
      images: [COORD_IMG, DRESS_IMG],
      isFeatured: 0,
      isNewArrival: 1,
      isBestSeller: 0,
    },
    {
      sku: 'WW-TOP-008',
      title: 'Sculpted Espresso Silk Sleeveless Top',
      slug: 'sculpted-espresso-silk-sleeveless-top',
      categorySlug: 'tops',
      description:
        'Demo catalog item. Clean boat-neck structured top cut in lustrous cocoa silk-blend fabric, designed to pair effortlessly with tailored trousers or pleated skirts.',
      fabric: 'Silk Satin Blend',
      care: 'Cold hand wash inside out.',
      mrp: 1899,
      sellingPrice: 1299,
      stock: 25,
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Chocolate Brown', hex: '#4A3028' },
        { name: 'Warm Beige', hex: '#E9DED2' },
      ],
      images: [COORD_IMG, ATELIER_IMG],
      isFeatured: 0,
      isNewArrival: 0,
      isBestSeller: 1,
    },
    {
      sku: 'WW-TOP-009',
      title: 'Beige Pleated Linen Resort Blouse',
      slug: 'beige-pleated-linen-resort-blouse',
      categorySlug: 'tops',
      description:
        'Demo catalog item. Tailored warm-sand short-sleeve blouse with crisp turned cuffs and a refined round neckline crafted for everyday sophistication.',
      fabric: 'Pure Breathable Linen',
      care: 'Gentle cold wash.',
      mrp: 1799,
      sellingPrice: 1199,
      stock: 22,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Warm Beige', hex: '#C8B097' },
        { name: 'Ivory White', hex: '#FAF8F5' },
      ],
      images: [DRESS_IMG, KURTI_IMG],
      isFeatured: 0,
      isNewArrival: 1,
      isBestSeller: 0,
    },
    {
      sku: 'WW-SAR-010',
      title: 'Heritage Ivory Tissue Border Saree',
      slug: 'heritage-ivory-tissue-border-saree',
      categorySlug: 'sarees',
      description:
        'Demo catalog item. Weightless cream-ivory ceremonial saree framed by finely woven paisley zari pallu work for timeless wedding and festive poise.',
      fabric: 'Silk Tissue Blend',
      care: 'Dry clean only.',
      mrp: 6899,
      sellingPrice: 4899,
      stock: 9,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Ivory Gold', hex: '#E9DED2' },
        { name: 'Espresso Contrast', hex: '#3E2723' },
      ],
      images: [SAREE_IMG, ATELIER_IMG],
      isFeatured: 1,
      isNewArrival: 0,
      isBestSeller: 1,
    },
    {
      sku: 'WW-ETH-011',
      title: 'Artisanal Embroidered Dupatta Kurta Set',
      slug: 'artisanal-embroidered-dupatta-kurta-set',
      categorySlug: 'ethnic-wear',
      description:
        'Demo catalog item. Three-piece ivory embroidered festive set featuring delicate botanical motifs and gossamer sheer dupatta edging.',
      fabric: 'Mulmul Silk Blend',
      care: 'Dry clean recommended.',
      mrp: 4499,
      sellingPrice: 3199,
      stock: 15,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Cream White', hex: '#FAF8F5' },
        { name: 'Primary Brown', hex: '#795548' },
      ],
      images: [KURTI_IMG, SAREE_IMG],
      isFeatured: 0,
      isNewArrival: 0,
      isBestSeller: 1,
    },
    {
      sku: 'WW-DRS-012',
      title: 'Atelier Belted A-Line Day Dress',
      slug: 'atelier-belted-a-line-day-dress',
      categorySlug: 'new-arrivals',
      description:
        'Demo catalog item. Minimalist neutral midi silhouette crafted with crisp waist pleats and tonal belt fastening for refined daytime dressing.',
      fabric: 'Cotton Linen Twill',
      care: 'Gentle machine wash cold.',
      mrp: 3899,
      sellingPrice: 2799,
      stock: 17,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Warm Sand', hex: '#D4BEA7' },
        { name: 'Dark Brown', hex: '#3E2723' },
      ],
      images: [DRESS_IMG, COORD_IMG],
      isFeatured: 1,
      isNewArrival: 1,
      isBestSeller: 0,
    },
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (
      sku, title, slug, description, fabric, care_instructions, category_id,
      mrp, selling_price, stock, sizes_json, colors_json,
      is_featured, is_new_arrival, is_best_seller, is_demo, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `);
  const insertImg = db.prepare(
    'INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?)',
  );
  const insertVar = db.prepare(
    'INSERT INTO product_variants (product_id, size, color, sku, stock) VALUES (?, ?, ?, ?, ?)',
  );

  for (const p of demoProducts) {
    const catId = catMap.get(p.categorySlug) ?? catRows[0].id;
    const res = insertProd.run(
      p.sku,
      p.title,
      p.slug,
      p.description,
      p.fabric,
      p.care,
      catId,
      p.mrp,
      p.sellingPrice,
      p.stock,
      JSON.stringify(p.sizes),
      JSON.stringify(p.colors),
      p.isFeatured,
      p.isNewArrival,
      p.isBestSeller,
    );
    const productId = Number(res.lastInsertRowid);
    p.images.forEach((url, idx) => {
      insertImg.run(productId, url, `${p.title} — view ${idx + 1}`, idx);
    });
    const perVariant = Math.max(1, Math.floor(p.stock / (p.sizes.length * p.colors.length)));
    for (const size of p.sizes) {
      for (const color of p.colors) {
        const colorCode = color.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
        insertVar.run(productId, size, color.name, `${p.sku}-${size}-${colorCode}`, perVariant);
      }
    }
  }
}
