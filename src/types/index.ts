export type Role = 'customer' | 'merchant' | 'admin'
export type StoreStatus = 'pending' | 'approved' | 'rejected' | 'suspended'
export type Fulfillment = 'delivery' | 'pickup'
export type OrderStatus =
  | 'pending' | 'confirmed' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled'
export type PaymentMethod = 'cash_on_delivery' | 'cash_on_pickup' | 'online'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled'

export interface Profile {
  id: string
  email: string | null
  full_name: string
  phone: string | null
  role: Role
  preferred_language: 'fr' | 'ar'
  is_suspended: boolean
  created_at: string
}

export interface StoreInput {
  name: string
  description: string
  city: string
  address: string
  phone: string
  image_url: string | null
  delivery_enabled: boolean
  pickup_enabled: boolean
  delivery_fee: number
  min_order: number
}

export interface Store extends StoreInput {
  id: string
  owner_id: string
  status: StoreStatus
  is_open: boolean
  rating_avg: number
  rating_count: number
  created_at: string
}

export interface StoreWithOwner extends Store {
  owner: Pick<Profile, 'full_name' | 'email' | 'phone'> | null
}

export interface CategoryInput {
  name_fr: string
  name_ar: string
  slug: string
  icon: string
  sort_order: number
}
export interface Category extends CategoryInput {
  id: string
}

export interface ProductInput {
  category_id: string
  name_fr: string
  name_ar: string | null
  description: string
  unit: string
  price: number
  image_url: string | null
  is_active: boolean
}
export interface Product extends ProductInput {
  id: string
  store_id: string
  stock: number
  created_at: string
}
export interface ProductWithStore extends Product {
  store: Pick<Store, 'id' | 'name' | 'city' | 'is_open'>
}

export interface AddressInput {
  label: string
  recipient: string
  phone: string
  street: string
  city: string
}
export interface Address extends AddressInput {
  id: string
}

export interface CartItem {
  id: string
  quantity: number
  product_id: string
  /** null when the product was hidden after being added */
  product: Product | null
}
export interface Cart {
  id: string
  store_id: string
  store: Store | null
  items: CartItem[]
}

export interface Payment {
  id: string
  order_id: string
  method: PaymentMethod
  status: PaymentStatus
  amount: number
  paid_at: string | null
  created_at: string
}
export interface Order {
  id: string
  order_number: number
  customer_id: string | null
  store_id: string
  store_name: string
  fulfillment: Fulfillment
  status: OrderStatus
  subtotal: number
  delivery_fee: number
  total: number
  contact_name: string
  contact_phone: string
  delivery_street: string | null
  delivery_city: string | null
  notes: string
  created_at: string
  payment: Pick<Payment, 'method' | 'status'> | null
}
export interface OrderItem {
  id: string
  product_name_fr: string
  product_name_ar: string | null
  unit: string
  unit_price: number
  quantity: number
  line_total: number
}
export interface OrderDetails extends Order {
  items: OrderItem[]
  history: { status: OrderStatus; created_at: string }[]
  review: { rating: number; comment: string } | null
}
export interface PaymentWithOrder extends Payment {
  order: Pick<Order, 'id' | 'order_number' | 'store_name' | 'contact_name'> | null
}

export interface Review {
  id: string
  author_name: string
  rating: number
  comment: string
  created_at: string
}

export interface AppNotification {
  id: string
  type: 'order_new' | 'order_status' | 'store_pending' | 'store_status'
  data: { order_id?: string; order_number?: number; store_name?: string; status?: string }
  read_at: string | null
  created_at: string
}

export interface SalesStats {
  revenue: number
  orders: number
  pending_orders: number
  completed_orders: number
  daily: { day: string; revenue: number; orders: number }[]
  top_products: { name: string; quantity: number; revenue: number }[]
}
export interface MerchantStats extends SalesStats {
  products: number
  low_stock: number
}
export interface AdminStats extends SalesStats {
  customers: number
  merchants: number
  stores: number
  pending_stores: number
}

export interface Page<T> {
  rows: T[]
  count: number
}
