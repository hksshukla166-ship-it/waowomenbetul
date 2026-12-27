export type UserRole = 'CUSTOMER' | 'ADMIN';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED';

export type PaymentMethod = 'RAZORPAY' | 'COD';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type DiscountType = 'PERCENT' | 'FIXED';
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductImage {
  id: number;
  url: string;
  altText: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: number;
  size: string;
  color: string;
  sku: string;
  stock: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface Product {
  id: number;
  sku: string;
  title: string;
  slug: string;
  description: string;
  fabric: string;
  careInstructions: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  mrp: number;
  sellingPrice: number;
  discountPercent: number;
  stock: number;
  sizes: string[];
  colors: ProductColor[];
  images: ProductImage[];
  variants: ProductVariant[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isDemo: boolean;
  isActive: boolean;
  viewCount: number;
  createdAt: string;
}

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface CartItem {
  id: number;
  productId: number;
  title: string;
  slug: string;
  image: string;
  categoryName: string;
  mrp: number;
  unitPrice: number;
  size: string;
  color: string;
  quantity: number;
  stock: number;
  availableSizes: string[];
  availableColors: ProductColor[];
  lineTotal: number;
}

export interface CartSummary {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  freeShippingAbove: number;
  discountAmount: number;
  appliedCoupon: string | null;
  totalAmount: number;
}

export interface Address {
  id: number;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface OrderItem {
  id: number;
  productId: number;
  productTitle: string;
  productImage: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface Coupon {
  id: number;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface Review {
  id: number;
  productId: number | null;
  productTitle?: string | null;
  author: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  verified: boolean;
  createdAt: string;
}

export interface Banner {
  id: number;
  headline: string;
  subtext: string;
  ctaLabel: string;
  ctaLink: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface StoreSettings {
  businessName: string;
  businessType: string;
  tagline: string;
  contactPhone: string;
  whatsappNumber: string;
  address: string;
  locationShort: string;
  businessHours: string;
  supportEmail: string | null;
  instagramUrl: string | null;
  googleRating: number;
  googleReviewCount: number;
  freeShippingAbove: number;
  flatShippingFee: number;
  announcements: string[];
}

export interface AdminAnalytics {
  totalSales: number;
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  totalCustomers: number;
  totalProducts: number;
  monthlyRevenue: { month: string; revenue: number; orders: number }[];
  bestSellingProducts: { productId: number; title: string; unitsSold: number; revenue: number }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
}

export const ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function safeImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://')) {
    return url;
  }
  return '';
}

export function safeExternalUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
