export type UserRole = "BUYER" | "ADMIN";

export type User = {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type RegisterInput = {
  email: string;
  password: string;
  displayName: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type UpdateProfileInput = {
  displayName?: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  priceVnd: number;
  salePriceVnd: number | null;
  stock: number;
  imageUrl: string | null;
  thumbnail: string | null;
  images: string[];
  category: Category;
};

export type ProductSort = "price_asc" | "price_desc" | "newest";

export type ProductQuery = {
  page?: number;
  limit?: number;
  category?: string;
  q?: string;
  sort?: ProductSort;
};

export type ProductPage = {
  items: Product[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CartItemInput = {
  productId: string;
  quantity: number;
};

export type CartItem = {
  productId: string;
  quantity: number;
  product: Product;
};

export type CheckoutInput = {
  recipientName: string;
  phone: string;
  address: string;
  productIds?: string[];
};

export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "SHIPPING" | "DELIVERED" | "CANCELLED";

export type OrderItem = {
  productName: string;
  productSlug: string;
  priceVndSnapshot: number;
  quantity: number;
};

export type OrderDetail = {
  id: string;
  status: OrderStatus;
  totalVnd: number;
  createdAt: string;
  recipientName: string;
  phone: string;
  address: string;
  items: OrderItem[];
  payment?: {
    paymentCode: string;
    status: string;
    createdAt: string;
    qrUrl?: string;
    expiresAt?: string;
    isExpired?: boolean;
  } | null;
};

export type CheckoutResponse = {
  order: OrderDetail;
  paymentCode: string;
  qrUrl: string;
  expiresAt: string;
};

export type ApiErrorEnvelope = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};
