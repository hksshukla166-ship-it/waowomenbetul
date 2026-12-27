import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import {
  attachContext,
  createSession,
  deleteSession,
  hashPassword,
  isAdminConfigured,
  mergeGuestCartAndWishlist,
  requireAdmin,
  requireAuth,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { db, initDatabase } from './server/db.ts';
import {
  evaluateCoupon,
  getAdminAnalytics,
  getBanners,
  getCartSummary,
  getCategories,
  getProductBySlugOrId,
  getReviews,
  getStoreSettings,
  hydrateOrders,
  queryProducts,
} from './server/queries.ts';
import { ALL_SIZES, ORDER_STATUSES, type OrderStatus } from './src/shared/types.ts';

initDatabase();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(attachContext);

const PORT = Number(process.env.PORT || 3000);

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `WW-${datePart}-${rand}`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

// ---------- Health & Bootstrap ----------
app.get('/api/bootstrap', (req: AuthenticatedRequest, res: Response) => {
  try {
    const settings = getStoreSettings();
    const categories = getCategories(false);
    const banners = getBanners(true);
    const cart = getCartSummary(req.user?.id ?? null, req.cartKey ?? null);
    const wishIds = getWishlistProductIds(req);
    const adminState = isAdminConfigured();
    res.json({
      settings,
      categories,
      banners,
      user: req.user ?? null,
      cart,
      wishlistProductIds: wishIds,
      adminSetupRequired: !adminState.hasAdminUser && !adminState.passcodeConfigured,
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Unable to load storefront configuration.' });
  }
});

function getWishlistProductIds(req: AuthenticatedRequest): number[] {
  const rows = req.user
    ? (db.prepare('SELECT product_id FROM wishlist_items WHERE user_id = ?').all(req.user.id) as {
        product_id: number;
      }[])
    : (db
        .prepare('SELECT product_id FROM wishlist_items WHERE session_key = ? AND user_id IS NULL')
        .all(req.cartKey ?? '') as { product_id: number }[]);
  return rows.map((r) => Number(r.product_id));
}

// ---------- Auth ----------
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(10).max(20).optional().or(z.literal('')),
  password: z.string().min(8).max(128),
});

app.post('/api/auth/register', (req: AuthenticatedRequest, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid name, email, and a password (min 8 characters).' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const passwordHash = hashPassword(parsed.data.password);
  const info = db
    .prepare('INSERT INTO users (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)')
    .run(parsed.data.fullName, email, parsed.data.phone || null, passwordHash, 'CUSTOMER');
  const userId = Number(info.lastInsertRowid);
  mergeGuestCartAndWishlist(userId, req.cartKey);
  const token = createSession(userId, res);
  res.status(201).json({
    token,
    user: {
      id: userId,
      fullName: parsed.data.fullName,
      email,
      phone: parsed.data.phone || null,
      role: 'CUSTOMER',
      isActive: true,
      createdAt: new Date().toISOString(),
    },
  });
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', (req: AuthenticatedRequest, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const row = db
    .prepare('SELECT id, full_name, email, phone, password_hash, role, is_active, created_at FROM users WHERE email = ?')
    .get(email) as Record<string, unknown> | undefined;
  if (!row || Number(row.is_active) !== 1 || !verifyPassword(parsed.data.password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const userId = Number(row.id);
  mergeGuestCartAndWishlist(userId, req.cartKey);
  const token = createSession(userId, res);
  res.json({
    token,
    user: {
      id: userId,
      fullName: String(row.full_name),
      email: String(row.email),
      phone: row.phone ? String(row.phone) : null,
      role: String(row.role),
      isActive: true,
      createdAt: String(row.created_at),
    },
  });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  deleteSession(req.sessionTokenHash, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user ?? null });
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
});

app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid name and phone number.' });
    return;
  }
  db.prepare("UPDATE users SET full_name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?").run(
    parsed.data.fullName,
    parsed.data.phone || null,
    req.user!.id,
  );
  res.json({
    user: {
      ...req.user!,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
    },
  });
});

// First-run Admin setup / passcode login
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const state = isAdminConfigured();
  res.json({
    hasAdminUser: state.hasAdminUser,
    passcodeConfigured: state.passcodeConfigured,
    needsSetup: !state.hasAdminUser && !state.passcodeConfigured,
  });
});

const adminClaimSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  password: z.string().min(8).max(128),
});

app.post('/api/admin/claim', (req: AuthenticatedRequest, res: Response) => {
  const state = isAdminConfigured();
  if (state.hasAdminUser || state.passcodeConfigured) {
    res.status(403).json({ error: 'Admin access is already configured.' });
    return;
  }
  const parsed = adminClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (min 8 characters).' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
  const hash = hashPassword(parsed.data.password);
  let adminId: number;
  if (existing) {
    db.prepare(
      "UPDATE users SET full_name = ?, password_hash = ?, role = 'ADMIN', is_active = 1, updated_at = datetime('now') WHERE id = ?",
    ).run(parsed.data.fullName, hash, existing.id);
    adminId = existing.id;
  } else {
    const info = db
      .prepare("INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'ADMIN', 1)")
      .run(parsed.data.fullName, email, hash);
    adminId = Number(info.lastInsertRowid);
  }
  const token = createSession(adminId, res);
  res.status(201).json({
    token,
    user: {
      id: adminId,
      fullName: parsed.data.fullName,
      email,
      phone: null,
      role: 'ADMIN',
      isActive: true,
      createdAt: new Date().toISOString(),
    },
  });
});

app.post('/api/admin/passcode-login', (req: AuthenticatedRequest, res: Response) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (!envPasscode) {
    res.status(404).json({ error: 'Admin passcode login is not enabled.' });
    return;
  }
  const parsed = z.object({ passcode: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter the admin passcode.' });
    return;
  }
  const a = Buffer.from(parsed.data.passcode);
  const b = Buffer.from(envPasscode);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Incorrect admin passcode.' });
    return;
  }
  let adminRow = db.prepare("SELECT * FROM users WHERE role = 'ADMIN' ORDER BY id ASC LIMIT 1").get() as
    | Record<string, unknown>
    | undefined;
  if (!adminRow) {
    const randomUnreachable = hashPassword(crypto.randomBytes(32).toString('hex'));
    const info = db
      .prepare("INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'ADMIN', 1)")
      .run('Store Administrator', 'admin@local.internal', randomUnreachable);
    adminRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<
      string,
      unknown
    >;
  }
  const adminId = Number(adminRow.id);
  const token = createSession(adminId, res);
  res.json({
    token,
    user: {
      id: adminId,
      fullName: String(adminRow.full_name),
      email: String(adminRow.email),
      phone: adminRow.phone ? String(adminRow.phone) : null,
      role: 'ADMIN',
      isActive: true,
      createdAt: String(adminRow.created_at),
    },
  });
});

// ---------- Public Storefront ----------
app.get('/api/categories', (_req: Request, res: Response) => {
  res.json({ categories: getCategories(false) });
});

app.get('/api/products', (req: Request, res: Response) => {
  const q = req.query;
  const products = queryProducts({
    search: typeof q.search === 'string' ? q.search : undefined,
    category: typeof q.category === 'string' ? q.category : undefined,
    minPrice: typeof q.minPrice === 'string' && q.minPrice ? Number(q.minPrice) : undefined,
    maxPrice: typeof q.maxPrice === 'string' && q.maxPrice ? Number(q.maxPrice) : undefined,
    size: typeof q.size === 'string' ? q.size : undefined,
    color: typeof q.color === 'string' ? q.color : undefined,
    featured: q.featured === 'true',
    newArrival: q.newArrival === 'true',
    bestSeller: q.bestSeller === 'true',
    sort: typeof q.sort === 'string' ? q.sort : undefined,
  });
  res.json({ products });
});

app.get('/api/products/:slugOrId', (req: AuthenticatedRequest, res: Response) => {
  const product = getProductBySlugOrId(String(req.params.slugOrId));
  if (!product || !product.isActive) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  db.prepare('UPDATE products SET view_count = view_count + 1 WHERE id = ?').run(product.id);

  // Track recently viewed in SQLite
  if (req.user) {
    db.prepare('DELETE FROM recently_viewed WHERE user_id = ? AND product_id = ?').run(req.user.id, product.id);
    db.prepare('INSERT INTO recently_viewed (user_id, product_id) VALUES (?, ?)').run(req.user.id, product.id);
  } else if (req.cartKey) {
    db.prepare('DELETE FROM recently_viewed WHERE session_key = ? AND user_id IS NULL AND product_id = ?').run(
      req.cartKey,
      product.id,
    );
    db.prepare('INSERT INTO recently_viewed (session_key, product_id) VALUES (?, ?)').run(req.cartKey, product.id);
  }

  const related = queryProducts({ category: product.categorySlug })
    .filter((p) => p.id !== product.id)
    .slice(0, 4);
  const reviews = getReviews('APPROVED', product.id);
  res.json({ product, related, reviews });
});

app.get('/api/recently-viewed', (req: AuthenticatedRequest, res: Response) => {
  const rows = req.user
    ? (db
        .prepare(
          `SELECT DISTINCT product_id FROM recently_viewed
           WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 8`,
        )
        .all(req.user.id) as { product_id: number }[])
    : (db
        .prepare(
          `SELECT DISTINCT product_id FROM recently_viewed
           WHERE session_key = ? AND user_id IS NULL ORDER BY viewed_at DESC LIMIT 8`,
        )
        .all(req.cartKey ?? '') as { product_id: number }[]);

  const products = rows
    .map((r) => getProductBySlugOrId(String(r.product_id)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isActive))
    .slice(0, 4);
  res.json({ products });
});

app.get('/api/pincode/:pin', (req: Request, res: Response) => {
  const pin = String(req.params.pin || '').trim();
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    res.status(400).json({ error: 'Enter a valid 6-digit Indian PIN code.' });
    return;
  }
  const isBetul = pin === '460001' || pin.startsWith('460');
  const isMP = pin.startsWith('45') || pin.startsWith('46') || pin.startsWith('47') || pin.startsWith('48');
  res.json({
    pinCode: pin,
    serviceable: true,
    codAvailable: true,
    estimatedDays: isBetul ? 'Same-day / 1–2 business days (Betul Local)' : isMP ? '2–4 business days (Madhya Pradesh)' : '4–7 business days (All India)',
    storePickup: isBetul,
  });
});

// ---------- Reviews ----------
app.get('/api/reviews', (_req: Request, res: Response) => {
  const settings = getStoreSettings();
  const reviews = getReviews('APPROVED');
  res.json({
    googleRating: settings.googleRating,
    googleReviewCount: settings.googleReviewCount,
    reviews,
  });
});

const reviewSchema = z.object({
  productId: z.number().int().positive().nullable().optional(),
  author: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(1000),
});

app.post('/api/reviews', (req: AuthenticatedRequest, res: Response) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please share your name, rating (1–5), and a comment of at least 10 characters.' });
    return;
  }
  db.prepare(
    `INSERT INTO reviews (product_id, user_id, author, rating, comment, status, verified)
     VALUES (?, ?, ?, ?, ?, 'PENDING', ?)`,
  ).run(
    parsed.data.productId ?? null,
    req.user?.id ?? null,
    parsed.data.author,
    parsed.data.rating,
    parsed.data.comment,
    req.user ? 1 : 0,
  );
  res.status(201).json({ message: 'Thank you. Your review has been submitted for moderation.' });
});

// ---------- Newsletter ----------
app.post('/api/newsletter', (req: Request, res: Response) => {
  const parsed = z.object({ email: z.string().trim().email().max(191) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const exists = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email);
  if (!exists) {
    db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(email);
  }
  res.json({ message: 'You are subscribed to WAO WOMAN style updates.' });
});

// ---------- Cart ----------
app.get('/api/cart', (req: AuthenticatedRequest, res: Response) => {
  const coupon = typeof req.query.coupon === 'string' ? req.query.coupon : undefined;
  res.json({ cart: getCartSummary(req.user?.id ?? null, req.cartKey ?? null, coupon) });
});

const addCartSchema = z.object({
  productId: z.number().int().positive(),
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(60),
  quantity: z.number().int().min(1).max(10).default(1),
});

app.post('/api/cart', (req: AuthenticatedRequest, res: Response) => {
  const parsed = addCartSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart item details.' });
    return;
  }
  const product = getProductBySlugOrId(String(parsed.data.productId));
  if (!product || !product.isActive) {
    res.status(404).json({ error: 'Product is no longer available.' });
    return;
  }
  if (product.stock < parsed.data.quantity) {
    res.status(400).json({ error: 'Requested quantity exceeds available stock.' });
    return;
  }
  const existing = req.user
    ? (db
        .prepare(
          'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ? AND color = ?',
        )
        .get(req.user.id, product.id, parsed.data.size, parsed.data.color) as
        | { id: number; quantity: number }
        | undefined)
    : (db
        .prepare(
          'SELECT id, quantity FROM cart_items WHERE session_key = ? AND user_id IS NULL AND product_id = ? AND size = ? AND color = ?',
        )
        .get(req.cartKey ?? '', product.id, parsed.data.size, parsed.data.color) as
        | { id: number; quantity: number }
        | undefined);

  if (existing) {
    const newQty = Math.min(product.stock, Math.min(10, existing.quantity + parsed.data.quantity));
    db.prepare("UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?").run(
      newQty,
      existing.id,
    );
  } else {
    db.prepare(
      'INSERT INTO cart_items (user_id, session_key, product_id, size, color, quantity) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(
      req.user?.id ?? null,
      req.user ? null : req.cartKey ?? null,
      product.id,
      parsed.data.size,
      parsed.data.color,
      parsed.data.quantity,
    );
  }
  res.json({ cart: getCartSummary(req.user?.id ?? null, req.cartKey ?? null) });
});

const updateCartSchema = z.object({
  quantity: z.number().int().min(1).max(10).optional(),
  size: z.string().trim().min(1).max(20).optional(),
  color: z.string().trim().min(1).max(60).optional(),
});

app.patch('/api/cart/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = updateCartSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid cart update.' });
    return;
  }
  const item = req.user
    ? (db.prepare('SELECT id, product_id, quantity, size, color FROM cart_items WHERE id = ? AND user_id = ?').get(
        id,
        req.user.id,
      ) as Record<string, unknown> | undefined)
    : (db
        .prepare(
          'SELECT id, product_id, quantity, size, color FROM cart_items WHERE id = ? AND session_key = ? AND user_id IS NULL',
        )
        .get(id, req.cartKey ?? '') as Record<string, unknown> | undefined);
  if (!item) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  const nextQty = parsed.data.quantity ?? Number(item.quantity);
  const product = db.prepare('SELECT stock FROM products WHERE id = ?').get(Number(item.product_id)) as
    | { stock: number }
    | undefined;
  if (product && nextQty > product.stock) {
    res.status(400).json({ error: `Only ${product.stock} available in stock.` });
    return;
  }
  db.prepare("UPDATE cart_items SET quantity = ?, size = ?, color = ?, updated_at = datetime('now') WHERE id = ?").run(
    nextQty,
    parsed.data.size ?? String(item.size),
    parsed.data.color ?? String(item.color),
    id,
  );
  res.json({ cart: getCartSummary(req.user?.id ?? null, req.cartKey ?? null) });
});

app.delete('/api/cart/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid cart item.' });
    return;
  }
  if (req.user) {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(id, req.user.id);
  } else {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND session_key = ? AND user_id IS NULL').run(
      id,
      req.cartKey ?? '',
    );
  }
  res.json({ cart: getCartSummary(req.user?.id ?? null, req.cartKey ?? null) });
});

app.post('/api/coupons/validate', (req: AuthenticatedRequest, res: Response) => {
  const parsed = z.object({ code: z.string().trim().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a coupon code.' });
    return;
  }
  const cart = getCartSummary(req.user?.id ?? null, req.cartKey ?? null);
  const evalResult = evaluateCoupon(parsed.data.code, cart.subtotal);
  if (evalResult.error) {
    res.status(400).json({ error: evalResult.error });
    return;
  }
  res.json({
    coupon: evalResult.coupon,
    discountAmount: evalResult.discountAmount,
    cart: getCartSummary(req.user?.id ?? null, req.cartKey ?? null, evalResult.coupon?.code),
  });
});

// ---------- Wishlist ----------
app.get('/api/wishlist', (req: AuthenticatedRequest, res: Response) => {
  const ids = getWishlistProductIds(req);
  const products = ids
    .map((id) => getProductBySlugOrId(String(id)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isActive));
  res.json({ products, productIds: ids });
});

app.post('/api/wishlist/toggle', (req: AuthenticatedRequest, res: Response) => {
  const parsed = z.object({ productId: z.number().int().positive() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product.' });
    return;
  }
  const productId = parsed.data.productId;
  const existing = req.user
    ? (db.prepare('SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?').get(req.user.id, productId) as
        | { id: number }
        | undefined)
    : (db
        .prepare('SELECT id FROM wishlist_items WHERE session_key = ? AND user_id IS NULL AND product_id = ?')
        .get(req.cartKey ?? '', productId) as { id: number } | undefined);

  let wishlisted = false;
  if (existing) {
    db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO wishlist_items (user_id, session_key, product_id) VALUES (?, ?, ?)').run(
      req.user?.id ?? null,
      req.user ? null : req.cartKey ?? null,
      productId,
    );
    wishlisted = true;
  }
  res.json({ wishlisted, productIds: getWishlistProductIds(req) });
});

// ---------- Saved Addresses ----------
app.get('/api/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user!.id) as Record<string, unknown>[];
  res.json({
    addresses: rows.map((r) => ({
      id: Number(r.id),
      fullName: String(r.full_name),
      phone: String(r.phone),
      street: String(r.street),
      city: String(r.city),
      state: String(r.state),
      pinCode: String(r.pin_code),
      isDefault: Number(r.is_default) === 1,
    })),
  });
});

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(10).max(15),
  street: z.string().trim().min(5).max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pinCode: z.string().trim().regex(/^[1-9][0-9]{5}$/),
  isDefault: z.boolean().optional(),
});

app.post('/api/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide complete valid address details.' });
    return;
  }
  if (parsed.data.isDefault) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.id);
  }
  db.prepare(
    'INSERT INTO addresses (user_id, full_name, phone, street, city, state, pin_code, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    req.user!.id,
    parsed.data.fullName,
    parsed.data.phone,
    parsed.data.street,
    parsed.data.city,
    parsed.data.state,
    parsed.data.pinCode,
    parsed.data.isDefault ? 1 : 0,
  );
  res.status(201).json({ ok: true });
});

app.delete('/api/addresses/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// ---------- Checkout & Orders ----------
const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(10).max(16),
  customerEmail: z.string().trim().email().max(191),
  street: z.string().trim().min(5).max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pinCode: z.string().trim().regex(/^[1-9][0-9]{5}$/),
  couponCode: z.string().trim().optional().nullable(),
  paymentMethod: z.enum(['COD', 'RAZORPAY']),
  notes: z.string().trim().max(400).optional(),
});

function clearActiveCart(req: AuthenticatedRequest) {
  if (req.user) {
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  } else {
    db.prepare('DELETE FROM cart_items WHERE session_key = ? AND user_id IS NULL').run(req.cartKey ?? '');
  }
}

app.post('/api/orders', (req: AuthenticatedRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required delivery details with a valid 6-digit PIN code.' });
    return;
  }
  const cart = getCartSummary(req.user?.id ?? null, req.cartKey ?? null, parsed.data.couponCode);
  if (cart.items.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  for (const item of cart.items) {
    if (item.stock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for ${item.title}.` });
      return;
    }
  }

  if (parsed.data.paymentMethod === 'RAZORPAY') {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      res.status(503).json({
        error: 'Online payment (Razorpay) is not configured yet. Please select Cash on Delivery to complete your order.',
      });
      return;
    }
  }

  const orderNumber = generateOrderNumber();
  const initialStatus: OrderStatus = parsed.data.paymentMethod === 'COD' ? 'CONFIRMED' : 'PENDING';
  const info = db
    .prepare(
      `INSERT INTO orders (
        order_number, user_id, customer_name, customer_phone, customer_email,
        street, city, state, pin_code, subtotal, discount_amount, shipping_fee,
        total_amount, coupon_code, payment_method, payment_status, order_status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`,
    )
    .run(
      orderNumber,
      req.user?.id ?? null,
      parsed.data.customerName,
      parsed.data.customerPhone,
      parsed.data.customerEmail.toLowerCase(),
      parsed.data.street,
      parsed.data.city,
      parsed.data.state,
      parsed.data.pinCode,
      cart.subtotal,
      cart.discountAmount,
      cart.shippingFee,
      cart.totalAmount,
      cart.appliedCoupon,
      parsed.data.paymentMethod,
      initialStatus,
      parsed.data.notes ?? null,
    );

  const orderId = Number(info.lastInsertRowid);
  const insertItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, product_title, product_image, size, color, unit_price, quantity, line_total)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const decStock = db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?');

  for (const item of cart.items) {
    insertItem.run(
      orderId,
      item.productId,
      item.title,
      item.image,
      item.size,
      item.color,
      item.unitPrice,
      item.quantity,
      item.lineTotal,
    );
    decStock.run(item.quantity, item.productId);
  }

  if (cart.appliedCoupon) {
    db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?').run(
      cart.appliedCoupon.toUpperCase(),
    );
  }

  clearActiveCart(req);

  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
  const order = hydrateOrders([row])[0];
  res.status(201).json({ order });
});

app.post('/api/payments/razorpay/order', async (req: AuthenticatedRequest, res: Response) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    res.status(503).json({ error: 'Razorpay credentials are not configured on the server.' });
    return;
  }
  const parsed = z.object({ orderNumber: z.string().trim().min(4) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order number.' });
    return;
  }
  const row = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(parsed.data.orderNumber) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (row.user_id !== null && (!req.user || (req.user.id !== Number(row.user_id) && req.user.role !== 'ADMIN'))) {
    res.status(403).json({ error: 'Unauthorized order access.' });
    return;
  }
  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Number(row.total_amount) * 100,
        currency: 'INR',
        receipt: String(row.order_number),
      }),
    });
    if (!rzpRes.ok) {
      res.status(502).json({ error: 'Unable to initialize Razorpay order. Please try Cash on Delivery.' });
      return;
    }
    const rzpData = (await rzpRes.json()) as { id: string; amount: number; currency: string };
    db.prepare("UPDATE orders SET razorpay_order_id = ?, updated_at = datetime('now') WHERE id = ?").run(
      rzpData.id,
      Number(row.id),
    );
    res.json({ keyId, razorpayOrderId: rzpData.id, amount: rzpData.amount, currency: rzpData.currency });
  } catch (err) {
    console.error('Razorpay order error:', err);
    res.status(502).json({ error: 'Payment gateway unreachable.' });
  }
});

app.post('/api/payments/razorpay/verify', (req: Request, res: Response) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    res.status(503).json({ error: 'Payment verification is not configured.' });
    return;
  }
  const parsed = z
    .object({
      orderNumber: z.string().trim().min(4),
      razorpay_order_id: z.string().trim().min(4),
      razorpay_payment_id: z.string().trim().min(4),
      razorpay_signature: z.string().trim().min(10),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment verification payload.' });
    return;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`)
    .digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(parsed.data.razorpay_signature, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(400).json({ error: 'Payment signature verification failed.' });
    return;
  }
  db.prepare(
    `UPDATE orders
     SET payment_status = 'PAID', order_status = 'CONFIRMED', razorpay_payment_id = ?, updated_at = datetime('now')
     WHERE order_number = ? AND razorpay_order_id = ?`,
  ).run(parsed.data.razorpay_payment_id, parsed.data.orderNumber, parsed.data.razorpay_order_id);
  const row = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(parsed.data.orderNumber) as
    | Record<string, unknown>
    | undefined;
  res.json({ verified: true, order: row ? hydrateOrders([row])[0] : null });
});

app.get('/api/orders/mine', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(req.user!.id) as Record<string, unknown>[];
  res.json({ orders: hydrateOrders(rows) });
});

app.get('/api/orders/track', (req: AuthenticatedRequest, res: Response) => {
  const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';
  const contact = typeof req.query.contact === 'string' ? req.query.contact.trim().toLowerCase() : '';
  if (!orderNumber || (!contact && !req.user)) {
    res.status(400).json({ error: 'Enter your order ID and email or mobile number.' });
    return;
  }
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNumber) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'No order found with that order ID.' });
    return;
  }
  const isOwner = req.user && (req.user.role === 'ADMIN' || Number(row.user_id) === req.user.id);
  const emailMatch = contact && String(row.customer_email).toLowerCase() === contact;
  const phoneMatch =
    contact && String(row.customer_phone).replace(/\D/g, '').endsWith(contact.replace(/\D/g, '').slice(-10)) && contact.replace(/\D/g, '').length >= 10;

  if (!isOwner && !emailMatch && !phoneMatch) {
    res.status(403).json({ error: 'Order ID does not match the provided contact details.' });
    return;
  }
  res.json({ order: hydrateOrders([row])[0] });
});

// ---------- Admin API (Strict RBAC) ----------
app.get('/api/admin/analytics', requireAdmin, (_req: Request, res: Response) => {
  res.json({ analytics: getAdminAnalytics() });
});

app.get('/api/admin/products', requireAdmin, (_req: Request, res: Response) => {
  res.json({ products: queryProducts({ includeInactive: true }), categories: getCategories(true) });
});

const adminProductSchema = z.object({
  title: z.string().trim().min(2).max(200),
  sku: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(3000),
  fabric: z.string().trim().max(160).optional().default(''),
  careInstructions: z.string().trim().max(255).optional().default(''),
  categoryId: z.number().int().positive(),
  mrp: z.number().int().min(1),
  sellingPrice: z.number().int().min(1),
  stock: z.number().int().min(0),
  sizes: z.array(z.string().trim().min(1)).min(1),
  colors: z.array(z.object({ name: z.string().trim().min(1), hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/) })).min(1),
  images: z.array(z.string().trim().min(1)).min(1),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isDemo: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

function validateImageUrl(u: string): boolean {
  return u.startsWith('/') || u.startsWith('https://') || u.startsWith('http://');
}

app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
  const parsed = adminProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required product fields.' });
    return;
  }
  const d = parsed.data;
  if (d.images.some((u) => !validateImageUrl(u))) {
    res.status(400).json({ error: 'Image URLs must be valid relative paths or http(s) URLs.' });
    return;
  }
  const slugBase = slugify(d.title);
  const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
  try {
    const info = db
      .prepare(
        `INSERT INTO products (
          sku, title, slug, description, fabric, care_instructions, category_id,
          mrp, selling_price, stock, sizes_json, colors_json,
          is_featured, is_new_arrival, is_best_seller, is_demo, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        d.sku.toUpperCase(),
        d.title,
        slug,
        d.description,
        d.fabric,
        d.careInstructions,
        d.categoryId,
        d.mrp,
        d.sellingPrice,
        d.stock,
        JSON.stringify(d.sizes.filter((s) => ALL_SIZES.includes(s.toUpperCase()) || s.length <= 10)),
        JSON.stringify(d.colors),
        d.isFeatured ? 1 : 0,
        d.isNewArrival ? 1 : 0,
        d.isBestSeller ? 1 : 0,
        d.isDemo ? 1 : 0,
        d.isActive ? 1 : 0,
      );
    const productId = Number(info.lastInsertRowid);
    const insertImg = db.prepare(
      'INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?)',
    );
    d.images.forEach((url, idx) => insertImg.run(productId, url, `${d.title} image ${idx + 1}`, idx));
    res.status(201).json({ product: getProductBySlugOrId(String(productId)) });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(409).json({ error: 'SKU already exists or invalid category selected.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = adminProductSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid product update payload.' });
    return;
  }
  const d = parsed.data;
  if (d.images.some((u) => !validateImageUrl(u))) {
    res.status(400).json({ error: 'Image URLs must be valid relative paths or http(s) URLs.' });
    return;
  }
  try {
    db.prepare(
      `UPDATE products
       SET sku = ?, title = ?, description = ?, fabric = ?, care_instructions = ?,
           category_id = ?, mrp = ?, selling_price = ?, stock = ?,
           sizes_json = ?, colors_json = ?,
           is_featured = ?, is_new_arrival = ?, is_best_seller = ?, is_demo = ?, is_active = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
    ).run(
      d.sku.toUpperCase(),
      d.title,
      d.description,
      d.fabric,
      d.careInstructions,
      d.categoryId,
      d.mrp,
      d.sellingPrice,
      d.stock,
      JSON.stringify(d.sizes),
      JSON.stringify(d.colors),
      d.isFeatured ? 1 : 0,
      d.isNewArrival ? 1 : 0,
      d.isBestSeller ? 1 : 0,
      d.isDemo ? 1 : 0,
      d.isActive ? 1 : 0,
      id,
    );
    db.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
    const insertImg = db.prepare(
      'INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?)',
    );
    d.images.forEach((url, idx) => insertImg.run(id, url, `${d.title} image ${idx + 1}`, idx));
    res.json({ product: getProductBySlugOrId(String(id)) });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(400).json({ error: 'Unable to update product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  try {
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    res.json({ ok: true });
  } catch {
    // If referenced by past orders, archive it cleanly
    db.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(id);
    res.json({ ok: true, archived: true });
  }
});

app.get('/api/admin/orders', requireAdmin, (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC').all() as Record<string, unknown>[];
  res.json({ orders: hydrateOrders(rows) });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z
    .object({
      orderStatus: z.enum(ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]).optional(),
      paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
    })
    .safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid order update.' });
    return;
  }
  const existing = db.prepare('SELECT order_status, payment_status FROM orders WHERE id = ?').get(id) as
    | { order_status: string; payment_status: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  db.prepare("UPDATE orders SET order_status = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?").run(
    parsed.data.orderStatus ?? existing.order_status,
    parsed.data.paymentStatus ?? existing.payment_status,
    id,
  );
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ order: hydrateOrders([row])[0] });
});

app.get('/api/admin/customers', requireAdmin, (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
              (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) as order_count,
              (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.user_id = u.id AND o.order_status != 'CANCELLED') as total_spent
       FROM users u
       WHERE u.role = 'CUSTOMER'
       ORDER BY u.created_at DESC`,
    )
    .all() as Record<string, unknown>[];
  res.json({
    customers: rows.map((r) => ({
      id: Number(r.id),
      fullName: String(r.full_name),
      email: String(r.email),
      phone: r.phone ? String(r.phone) : null,
      isActive: Number(r.is_active) === 1,
      createdAt: String(r.created_at),
      orderCount: Number(r.order_count ?? 0),
      totalSpent: Number(r.total_spent ?? 0),
    })),
  });
});

app.patch('/api/admin/customers/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid status update.' });
    return;
  }
  db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ? AND role = 'CUSTOMER'").run(
    parsed.data.isActive ? 1 : 0,
    id,
  );
  res.json({ ok: true });
});

app.get('/api/admin/coupons', requireAdmin, (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() as Record<string, unknown>[];
  res.json({
    coupons: rows.map((r) => ({
      id: Number(r.id),
      code: String(r.code),
      discountType: String(r.discount_type),
      discountValue: Number(r.discount_value),
      minOrderValue: Number(r.min_order_value),
      maxDiscount: r.max_discount !== null ? Number(r.max_discount) : null,
      usageLimit: r.usage_limit !== null ? Number(r.usage_limit) : null,
      usedCount: Number(r.used_count),
      isActive: Number(r.is_active) === 1,
      expiresAt: r.expires_at ? String(r.expires_at) : null,
      createdAt: String(r.created_at),
    })),
  });
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(40),
  discountType: z.enum(['PERCENT', 'FIXED']),
  discountValue: z.number().int().min(1),
  minOrderValue: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(1).nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
});

app.post('/api/admin/coupons', requireAdmin, (req: Request, res: Response) => {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter valid coupon parameters.' });
    return;
  }
  const d = parsed.data;
  try {
    db.prepare(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_value, max_discount, usage_limit, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
    ).run(d.code.toUpperCase(), d.discountType, d.discountValue, d.minOrderValue, d.maxDiscount ?? null, d.usageLimit ?? null);
    res.status(201).json({ ok: true });
  } catch {
    res.status(409).json({ error: 'A coupon with this code already exists.' });
  }
});

app.patch('/api/admin/coupons/:id', requireAdmin, (req: Request, res: Response) => {
  const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon update.' });
    return;
  }
  db.prepare('UPDATE coupons SET is_active = ? WHERE id = ?').run(parsed.data.isActive ? 1 : 0, Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req: Request, res: Response) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/reviews', requireAdmin, (_req: Request, res: Response) => {
  res.json({ reviews: getReviews() });
});

app.patch('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
  const parsed = z.object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED']), verified: z.boolean().optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review moderation update.' });
    return;
  }
  db.prepare('UPDATE reviews SET status = ?, verified = COALESCE(?, verified) WHERE id = ?').run(
    parsed.data.status,
    typeof parsed.data.verified === 'boolean' ? (parsed.data.verified ? 1 : 0) : null,
    Number(req.params.id),
  );
  res.json({ ok: true });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/banners', requireAdmin, (_req: Request, res: Response) => {
  res.json({ banners: getBanners(false) });
});

const bannerSchema = z.object({
  headline: z.string().trim().min(3).max(200),
  subtext: z.string().trim().min(3).max(400),
  ctaLabel: z.string().trim().min(2).max(60),
  ctaLink: z.string().trim().min(1).max(255),
  imageUrl: z.string().trim().min(1).max(500),
  isActive: z.boolean().optional().default(true),
});

app.put('/api/admin/banners/:id', requireAdmin, (req: Request, res: Response) => {
  const parsed = bannerSchema.safeParse(req.body);
  if (!parsed.success || !validateImageUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'Invalid banner details.' });
    return;
  }
  const d = parsed.data;
  db.prepare(
    'UPDATE banners SET headline = ?, subtext = ?, cta_label = ?, cta_link = ?, image_url = ?, is_active = ? WHERE id = ?',
  ).run(d.headline, d.subtext, d.ctaLabel, d.ctaLink, d.imageUrl, d.isActive ? 1 : 0, Number(req.params.id));
  res.json({ banners: getBanners(false) });
});

const settingsSchema = z.object({
  businessName: z.string().trim().min(2).max(160),
  tagline: z.string().trim().min(2).max(255),
  contactPhone: z.string().trim().min(8).max(30),
  whatsappNumber: z.string().trim().min(10).max(20),
  address: z.string().trim().min(5).max(400),
  locationShort: z.string().trim().min(2).max(120),
  businessHours: z.string().trim().min(2).max(255),
  supportEmail: z.string().trim().email().nullable().optional().or(z.literal('')),
  instagramUrl: z.string().trim().url().nullable().optional().or(z.literal('')),
  freeShippingAbove: z.number().int().min(0),
  flatShippingFee: z.number().int().min(0),
  announcements: z.array(z.string().trim().min(2).max(140)).min(1),
});

app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check all business setting fields.' });
    return;
  }
  const d = parsed.data;
  db.prepare(
    `UPDATE store_settings
     SET business_name = ?, tagline = ?, contact_phone = ?, whatsapp_number = ?,
         address = ?, location_short = ?, business_hours = ?, support_email = ?,
         instagram_url = ?, free_shipping_above = ?, flat_shipping_fee = ?,
         announcements_json = ?, updated_at = datetime('now')
     WHERE id = 1`,
  ).run(
    d.businessName,
    d.tagline,
    d.contactPhone,
    d.whatsappNumber,
    d.address,
    d.locationShort,
    d.businessHours,
    d.supportEmail || null,
    d.instagramUrl || null,
    d.freeShippingAbove,
    d.flatShippingFee,
    JSON.stringify(d.announcements),
  );
  res.json({ settings: getStoreSettings() });
});

app.post('/api/admin/categories', requireAdmin, (req: Request, res: Response) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      description: z.string().trim().max(300).optional().default(''),
      imageUrl: z.string().trim().min(1),
    })
    .safeParse(req.body);
  if (!parsed.success || !validateImageUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'Provide a valid category name and image URL.' });
    return;
  }
  const slug = slugify(parsed.data.name);
  try {
    db.prepare('INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, 99, 1)').run(
      parsed.data.name,
      slug,
      parsed.data.description,
      parsed.data.imageUrl,
    );
    res.status(201).json({ categories: getCategories(true) });
  } catch {
    res.status(409).json({ error: 'Category already exists.' });
  }
});

// Fallback for unknown API routes
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.' });
});

// ---------- Vite / Static Assets ----------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build missing.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WAO WOMAN BETUL server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
