export type UUID = string
export type Application = {
  business: string
  phone: string
  status: 'pending' | 'approved' | 'rejected'
}
export type Profile = {
  id: UUID
  email: string
  name: string
  role: 'admin' | 'retailer' | 'customer'
  active: boolean
  retailers: Application | null
}
export type Address = {
  id: UUID
  recipient: string
  phone: string
  street: string
  city: string
  state: string
  pin: string
}
export type Named = { id: UUID; name: string; active: boolean }
export type Prices = { cost: number; retail: number; wholesale: number; mrp: number }
export type Stock = { stock: number; available: number; reserved: number }
export type Variant = Named & { sku: string; inventory: Stock; product_prices: Prices }
export type Product = Named & {
  model: string
  description: string
  brand_id: UUID
  category_id: UUID
  warranty: string
  specs: Record<string, string>
  visible: boolean
  featured: boolean
  product_images: { id: UUID; url: string }[]
  product_variants: Variant[]
}
export type Listing = Pick<
  Product,
  'id' | 'name' | 'description' | 'model' | 'specs' | 'warranty' | 'featured'
> & {
  brand: string
  category: string
  images: string[]
  variants: { id: UUID; name: string; sku: string; price: number; mrp: number; available: number }[]
}
export type CartItem = {
  id: UUID
  name: string
  sku: string
  price: number
  quantity: number
  available: number
}
export type Order = {
  id: UUID
  created_at: string
  total: number
  user_id: UUID
  delivery: Address
  channel: string
  status: string
  tracking: string
  payments: { method: string; status: string; reference?: string }
  order_items: CartItem[]
}
export type Page<T> = { items: T[]; total: number }
export const money = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n / 100)
export const categories = [
  'Wireless earbuds',
  'Wireless headphones',
  'Bluetooth neckbands',
  'Bluetooth speakers',
  'Wired earphones',
  'Chargers',
  'Charging cables',
  'Electronic accessories',
]
export const methods = { cod: 'Cash on delivery', upi: 'UPI', bank: 'Bank transfer' } as const
export type Method = keyof typeof methods
export const orderSteps: Record<string, string[]> = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
}
export const isWholesale = (p?: Profile) =>
  !!(p?.active && p.role === 'retailer' && p.retailers?.status === 'approved')
