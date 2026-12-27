import { db } from './db.ts';
import type {
  AdminAnalytics,
  Banner,
  CartItem,
  CartSummary,
  Category,
  Coupon,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductColor,
  ProductImage,
  ProductVariant,
  Review,
  StoreSettings,
} from '../src/shared/types.ts';

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getStoreSettings(): StoreSettings {
  const row = db.prepare('SELECT * FROM store_settings WHERE id = 1').get() as Record<string, unknown>;
  return {
    businessName: String(row.business_name),
    businessType: String(row.business_type),
    tagline: String(row.tagline),
    contactPhone: String(row.contact_phone),
    whatsappNumber: String(row.whatsapp_number),
    address: String(row.address),
    locationShort: String(row.location_short),
    businessHours: String(row.business_hours),
    supportEmail: row.support_email ? String(row.support_email) : null,
    instagramUrl: row.instagram_url ? String(row.instagram_url) : null,
    googleRating: Number(row.google_rating),
    googleReviewCount: Number(row.google_review_count),
    freeShippingAbove: Number(row.free_shipping_above),
    flatShippingFee: Number(row.flat_shipping_fee),
    announcements: safeJsonParse<string[]>(String(row.announcements_json), [
      'Discover Your Perfect Style.',
      'New Collection Now Available.',
      'Upgrade Your Wardrobe with WAO WOMAN.',
    ]),
  };
}

export function getCategories(includeInactive = false): Category[] {
  const sql = includeInactive
    ? `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) as product_count
       FROM categories c ORDER BY c.sort_order ASC, c.id ASC`
    : `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) as product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC, c.id ASC`;
  const rows = db.prepare(sql).all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description ?? ''),
    imageUrl: String(r.image_url),
    sortOrder: Number(r.sort_order),
    isActive: Number(r.is_active) === 1,
    productCount: Number(r.product_count ?? 0),
  }));
}

export function getBanners(onlyActive = true): Banner[] {
  const rows = db
    .prepare(
      onlyActive
        ? 'SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM banners ORDER BY sort_order ASC, id ASC',
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    headline: String(r.headline),
    subtext: String(r.subtext),
    ctaLabel: String(r.cta_label),
    ctaLink: String(r.cta_link),
    imageUrl: String(r.image_url),
    sortOrder: Number(r.sort_order),
    isActive: Number(r.is_active) === 1,
  }));
}

function hydrateProducts(rows: Record<string, unknown>[]): Product[] {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => Number(r.id));
  const placeholders = ids.map(() => '?').join(',');

  const imgRows = db
    .prepare(`SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`)
    .all(...ids) as Record<string, unknown>[];
  const imgMap = new Map<number, ProductImage[]>();
  for (const r of imgRows) {
    const pid = Number(r.product_id);
    const list = imgMap.get(pid) ?? [];
    list.push({
      id: Number(r.id),
      url: String(r.url),
      altText: String(r.alt_text ?? ''),
      sortOrder: Number(r.sort_order),
    });
    imgMap.set(pid, list);
  }

  const varRows = db
    .prepare(`SELECT * FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY id ASC`)
    .all(...ids) as Record<string, unknown>[];
  const varMap = new Map<number, ProductVariant[]>();
  for (const r of varRows) {
    const pid = Number(r.product_id);
    const list = varMap.get(pid) ?? [];
    list.push({
      id: Number(r.id),
      size: String(r.size),
      color: String(r.color),
      sku: String(r.sku),
      stock: Number(r.stock),
    });
    varMap.set(pid, list);
  }

  return rows.map((r) => {
    const id = Number(r.id);
    const mrp = Number(r.mrp);
    const sellingPrice = Number(r.selling_price);
    const discountPercent = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
    return {
      id,
      sku: String(r.sku),
      title: String(r.title),
      slug: String(r.slug),
      description: String(r.description),
      fabric: String(r.fabric ?? ''),
      careInstructions: String(r.care_instructions ?? ''),
      categoryId: Number(r.category_id),
      categoryName: String(r.category_name ?? ''),
      categorySlug: String(r.category_slug ?? ''),
      mrp,
      sellingPrice,
      discountPercent,
      stock: Number(r.stock),
      sizes: safeJsonParse<string[]>(String(r.sizes_json), []),
      colors: safeJsonParse<ProductColor[]>(String(r.colors_json), []),
      images: imgMap.get(id) ?? [],
      variants: varMap.get(id) ?? [],
      isFeatured: Number(r.is_featured) === 1,
      isNewArrival: Number(r.is_new_arrival) === 1,
      isBestSeller: Number(r.is_best_seller) === 1,
      isDemo: Number(r.is_demo) === 1,
      isActive: Number(r.is_active) === 1,
      viewCount: Number(r.view_count ?? 0),
      createdAt: String(r.created_at),
    };
  });
}

export interface ProductQueryFilters {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  sort?: string;
  includeInactive?: boolean;
}

export function queryProducts(filters: ProductQueryFilters = {}): Product[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (!filters.includeInactive) {
    clauses.push('p.is_active = 1');
  }
  if (filters.search && filters.search.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push('(LOWER(p.title) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(p.sku) LIKE ?)');
    params.push(q, q, q, q);
  }
  if (filters.category && filters.category !== 'all') {
    if (filters.category === 'new-arrivals') {
      clauses.push('(p.is_new_arrival = 1 OR c.slug = ?)');
      params.push('new-arrivals');
    } else {
      clauses.push('c.slug = ?');
      params.push(filters.category);
    }
  }
  if (typeof filters.minPrice === 'number' && Number.isFinite(filters.minPrice)) {
    clauses.push('p.selling_price >= ?');
    params.push(filters.minPrice);
  }
  if (typeof filters.maxPrice === 'number' && Number.isFinite(filters.maxPrice)) {
    clauses.push('p.selling_price <= ?');
    params.push(filters.maxPrice);
  }
  if (filters.featured) clauses.push('p.is_featured = 1');
  if (filters.newArrival) clauses.push('p.is_new_arrival = 1');
  if (filters.bestSeller) clauses.push('p.is_best_seller = 1');

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  let orderBy = 'ORDER BY p.created_at DESC, p.id DESC';
  switch (filters.sort) {
    case 'price_asc':
      orderBy = 'ORDER BY p.selling_price ASC, p.id ASC';
      break;
    case 'price_desc':
      orderBy = 'ORDER BY p.selling_price DESC, p.id DESC';
      break;
    case 'popular':
      orderBy = 'ORDER BY p.is_best_seller DESC, p.view_count DESC, p.id ASC';
      break;
    case 'newest':
    default:
      orderBy = 'ORDER BY p.is_new_arrival DESC, p.id DESC';
      break;
  }

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${where}
       ${orderBy}`,
    )
    .all(...params) as Record<string, unknown>[];

  let products = hydrateProducts(rows);

  if (filters.size && filters.size.trim()) {
    const targetSize = filters.size.trim().toUpperCase();
    products = products.filter((p) => p.sizes.map((s) => s.toUpperCase()).includes(targetSize));
  }
  if (filters.color && filters.color.trim()) {
    const targetColor = filters.color.trim().toLowerCase();
    products = products.filter((p) => p.colors.some((c) => c.name.toLowerCase().includes(targetColor)));
  }

  return products;
}

export function getProductBySlugOrId(slugOrId: string): Product | null {
  const isNum = /^\d+$/.test(slugOrId);
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${isNum ? 'p.id = ?' : 'p.slug = ?'}`,
    )
    .get(isNum ? Number(slugOrId) : slugOrId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateProducts([row])[0] ?? null;
}

export function evaluateCoupon(code: string | null | undefined, subtotal: number): {
  coupon: Coupon | null;
  discountAmount: number;
  error: string | null;
} {
  if (!code || !code.trim()) return { coupon: null, discountAmount: 0, error: null };
  const normalized = code.trim().toUpperCase();
  const row = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(normalized) as
    | Record<string, unknown>
    | undefined;
  if (!row || Number(row.is_active) !== 1) {
    return { coupon: null, discountAmount: 0, error: 'Invalid or inactive coupon code.' };
  }
  if (row.expires_at && new Date(String(row.expires_at)).getTime() < Date.now()) {
    return { coupon: null, discountAmount: 0, error: 'This coupon has expired.' };
  }
  if (row.usage_limit !== null && Number(row.used_count) >= Number(row.usage_limit)) {
    return { coupon: null, discountAmount: 0, error: 'This coupon usage limit has been reached.' };
  }
  const minOrder = Number(row.min_order_value ?? 0);
  if (subtotal < minOrder) {
    return {
      coupon: null,
      discountAmount: 0,
      error: `Minimum order value of ₹${minOrder} required for ${normalized}.`,
    };
  }
  const discountType = String(row.discount_type) as 'PERCENT' | 'FIXED';
  const discountValue = Number(row.discount_value);
  let discount = discountType === 'PERCENT' ? Math.round((subtotal * discountValue) / 100) : discountValue;
  if (row.max_discount !== null) {
    discount = Math.min(discount, Number(row.max_discount));
  }
  discount = Math.max(0, Math.min(discount, subtotal));

  return {
    coupon: {
      id: Number(row.id),
      code: String(row.code),
      discountType,
      discountValue,
      minOrderValue: minOrder,
      maxDiscount: row.max_discount !== null ? Number(row.max_discount) : null,
      usageLimit: row.usage_limit !== null ? Number(row.usage_limit) : null,
      usedCount: Number(row.used_count),
      isActive: Number(row.is_active) === 1,
      expiresAt: row.expires_at ? String(row.expires_at) : null,
      createdAt: String(row.created_at),
    },
    discountAmount: discount,
    error: null,
  };
}

export function getCartSummary(userId: number | null, cartKey: string | null, couponCode?: string | null): CartSummary {
  const settings = getStoreSettings();
  const rows = userId
    ? (db
        .prepare(
          `SELECT ci.id, ci.product_id, ci.size, ci.color, ci.quantity,
                  p.title, p.slug, p.mrp, p.selling_price, p.stock, p.sizes_json, p.colors_json,
                  c.name as category_name,
                  (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) as image
           FROM cart_items ci
           JOIN products p ON p.id = ci.product_id
           JOIN categories c ON c.id = p.category_id
           WHERE ci.user_id = ? AND p.is_active = 1
           ORDER BY ci.id DESC`,
        )
        .all(userId) as Record<string, unknown>[])
    : (db
        .prepare(
          `SELECT ci.id, ci.product_id, ci.size, ci.color, ci.quantity,
                  p.title, p.slug, p.mrp, p.selling_price, p.stock, p.sizes_json, p.colors_json,
                  c.name as category_name,
                  (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) as image
           FROM cart_items ci
           JOIN products p ON p.id = ci.product_id
           JOIN categories c ON c.id = p.category_id
           WHERE ci.session_key = ? AND ci.user_id IS NULL AND p.is_active = 1
           ORDER BY ci.id DESC`,
        )
        .all(cartKey ?? '') as Record<string, unknown>[]);

  const items: CartItem[] = rows.map((r) => {
    const unitPrice = Number(r.selling_price);
    const quantity = Number(r.quantity);
    return {
      id: Number(r.id),
      productId: Number(r.product_id),
      title: String(r.title),
      slug: String(r.slug),
      image: String(r.image ?? ''),
      categoryName: String(r.category_name),
      mrp: Number(r.mrp),
      unitPrice,
      size: String(r.size),
      color: String(r.color),
      quantity,
      stock: Number(r.stock),
      availableSizes: safeJsonParse<string[]>(String(r.sizes_json), []),
      availableColors: safeJsonParse<ProductColor[]>(String(r.colors_json), []),
      lineTotal: unitPrice * quantity,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const shippingFee = subtotal === 0 || subtotal >= settings.freeShippingAbove ? 0 : settings.flatShippingFee;
  const evalResult = evaluateCoupon(couponCode, subtotal);
  const discountAmount = evalResult.error ? 0 : evalResult.discountAmount;
  const appliedCoupon = evalResult.coupon ? evalResult.coupon.code : null;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  return {
    items,
    itemCount,
    subtotal,
    shippingFee,
    freeShippingAbove: settings.freeShippingAbove,
    discountAmount,
    appliedCoupon,
    totalAmount,
  };
}

export function hydrateOrders(rows: Record<string, unknown>[]): Order[] {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => Number(r.id));
  const placeholders = ids.map(() => '?').join(',');
  const itemRows = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
    .all(...ids) as Record<string, unknown>[];
  const itemMap = new Map<number, OrderItem[]>();
  for (const ir of itemRows) {
    const oid = Number(ir.order_id);
    const list = itemMap.get(oid) ?? [];
    list.push({
      id: Number(ir.id),
      productId: Number(ir.product_id),
      productTitle: String(ir.product_title),
      productImage: String(ir.product_image),
      size: String(ir.size),
      color: String(ir.color),
      unitPrice: Number(ir.unit_price),
      quantity: Number(ir.quantity),
      lineTotal: Number(ir.line_total),
    });
    itemMap.set(oid, list);
  }

  return rows.map((r) => ({
    id: Number(r.id),
    orderNumber: String(r.order_number),
    userId: r.user_id !== null ? Number(r.user_id) : null,
    customerName: String(r.customer_name),
    customerPhone: String(r.customer_phone),
    customerEmail: String(r.customer_email),
    street: String(r.street),
    city: String(r.city),
    state: String(r.state),
    pinCode: String(r.pin_code),
    subtotal: Number(r.subtotal),
    discountAmount: Number(r.discount_amount),
    shippingFee: Number(r.shipping_fee),
    totalAmount: Number(r.total_amount),
    couponCode: r.coupon_code ? String(r.coupon_code) : null,
    paymentMethod: String(r.payment_method) as 'RAZORPAY' | 'COD',
    paymentStatus: String(r.payment_status) as 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED',
    orderStatus: String(r.order_status) as OrderStatus,
    razorpayOrderId: r.razorpay_order_id ? String(r.razorpay_order_id) : null,
    razorpayPaymentId: r.razorpay_payment_id ? String(r.razorpay_payment_id) : null,
    notes: r.notes ? String(r.notes) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    items: itemMap.get(Number(r.id)) ?? [],
  }));
}

export function getReviews(statusFilter?: string, productId?: number): Review[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (statusFilter) {
    clauses.push('r.status = ?');
    params.push(statusFilter);
  }
  if (typeof productId === 'number') {
    clauses.push('r.product_id = ?');
    params.push(productId);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT r.*, p.title as product_title
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       ${where}
       ORDER BY r.created_at DESC, r.id DESC`,
    )
    .all(...params) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    productId: r.product_id !== null ? Number(r.product_id) : null,
    productTitle: r.product_title ? String(r.product_title) : null,
    author: String(r.author),
    rating: Number(r.rating),
    comment: String(r.comment),
    status: String(r.status) as 'PENDING' | 'APPROVED' | 'REJECTED',
    verified: Number(r.verified) === 1,
    createdAt: String(r.created_at),
  }));
}

export function getAdminAnalytics(): AdminAnalytics {
  const summary = db
    .prepare(
      `SELECT
        COUNT(*) as total_orders,
        COALESCE(SUM(CASE WHEN order_status != 'CANCELLED' THEN total_amount ELSE 0 END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN order_status = 'PENDING' THEN 1 ELSE 0 END), 0) as pending_orders,
        COALESCE(SUM(CASE WHEN order_status = 'DELIVERED' THEN 1 ELSE 0 END), 0) as delivered_orders
       FROM orders`,
    )
    .get() as Record<string, unknown>;

  const salesRow = db
    .prepare(
      `SELECT COALESCE(SUM(oi.quantity), 0) as units
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.order_status != 'CANCELLED'`,
    )
    .get() as { units: number };

  const custRow = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'CUSTOMER'").get() as { c: number };
  const prodRow = db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number };

  const monthlyRows = db
    .prepare(
      `SELECT strftime('%Y-%m', created_at) as month,
              COALESCE(SUM(CASE WHEN order_status != 'CANCELLED' THEN total_amount ELSE 0 END), 0) as revenue,
              COUNT(*) as orders
       FROM orders
       GROUP BY strftime('%Y-%m', created_at)
       ORDER BY month ASC
       LIMIT 12`,
    )
    .all() as { month: string; revenue: number; orders: number }[];

  const bestRows = db
    .prepare(
      `SELECT oi.product_id, oi.product_title as title, SUM(oi.quantity) as units_sold, SUM(oi.line_total) as revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.order_status != 'CANCELLED'
       GROUP BY oi.product_id, oi.product_title
       ORDER BY units_sold DESC
       LIMIT 5`,
    )
    .all() as { product_id: number; title: string; units_sold: number; revenue: number }[];

  const statusRows = db
    .prepare('SELECT order_status as status, COUNT(*) as count FROM orders GROUP BY order_status')
    .all() as { status: OrderStatus; count: number }[];

  return {
    totalSales: Number(salesRow.units ?? 0),
    totalRevenue: Number(summary.total_revenue ?? 0),
    totalOrders: Number(summary.total_orders ?? 0),
    pendingOrders: Number(summary.pending_orders ?? 0),
    deliveredOrders: Number(summary.delivered_orders ?? 0),
    totalCustomers: Number(custRow.c ?? 0),
    totalProducts: Number(prodRow.c ?? 0),
    monthlyRevenue: monthlyRows.map((m) => ({
      month: m.month,
      revenue: Number(m.revenue),
      orders: Number(m.orders),
    })),
    bestSellingProducts: bestRows.map((b) => ({
      productId: Number(b.product_id),
      title: String(b.title),
      unitsSold: Number(b.units_sold),
      revenue: Number(b.revenue),
    })),
    statusBreakdown: statusRows.map((s) => ({ status: s.status, count: Number(s.count) })),
  };
}
