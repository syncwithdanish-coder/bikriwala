export interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string;
  is_verified: boolean;
  created_at: string;
}

export interface Address {
  id: number;
  label: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  description?: string;
  price: number;
  compare_price?: number;
  category: string;
  stock: number;
  is_active: boolean;
  is_featured: boolean;
  images: string[];
  tags: string[];
  weight_grams?: number;
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  description?: string;
  coupon_type: 'percentage' | 'flat';
  value: number;
  min_order_value: number;
  max_discount?: number;
  usage_limit?: number;
  used_count: number;
  is_active: boolean;
  expires_at?: string;
  created_at: string;
}

export interface OrderItem {
  product_name: string;
  product_price: number;
  quantity: number;
  subtotal: number;
}

export interface TrackingEvent {
  status: string;
  message: string;
  location?: string;
  created_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  subtotal: number;
  shipping_charge: number;
  discount: number;
  coupon_code?: string;
  total: number;
  status: string;
  payment_status: string;
  razorpay_payment_id?: string;
  tracking_number?: string;
  courier?: string;
  items: OrderItem[];
  tracking_events: TrackingEvent[];
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Analytics {
  total_orders: number;
  total_revenue: number;
  total_customers: number;
  total_products: number;
  orders_by_status: Record<string, number>;
  low_stock_count: number;
  recent_orders: {
    order_number: string;
    customer_name: string;
    total: number;
    status: string;
    created_at: string;
  }[];
}
