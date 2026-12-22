// Domain types shared across the store. Money is always an integer number of cents.

export interface Color {
  name: string
  hex: string
}

export interface Product {
  id: string
  name: string
  /** Current price in cents. */
  price: number
  /** Original price in cents; the product is on sale when this is above `price`. */
  compareAtPrice?: number
  category: string
  description: string
  /** Placeholder shown when there is no `image`. */
  emoji: string
  /** Square photo in public/images/products/, showing the first color. */
  image?: string
  /** Swatches; the first one is the default selection. */
  colors: Color[]
  rating: number
  isNew: boolean
  inStock: boolean
}

export type ProductsStatus = 'loading' | 'ready' | 'error'

export interface ProductsContextValue {
  /** Empty until `status` is 'ready'. */
  products: Product[]
  productsById: ReadonlyMap<string, Product>
  status: ProductsStatus
  /** Loads the catalog again after an error. */
  retry: () => void
}

export interface Collection {
  id: string
  label: string
  select: (products: Product[]) => Product[]
}

export interface Link {
  label: string
  href: string
}

export interface HeroSlide {
  id: string
  image: string
  alt: string
  /** CSS object-position that keeps the subject in frame when the photo is cropped. */
  objectPosition: string
  /** Where the text block sits, so it covers empty space rather than the subject. */
  align: 'center' | 'left' | 'right'
  title: string
  text: string
  primary: Link
  secondary: Link
}

interface DiscountBase {
  description: string
  /** Minimum bag total in cents for the code to take effect. */
  minSubtotal?: number
}

export type Discount = (DiscountBase & { percentOff: number }) | (DiscountBase & { amountOff: number })

export interface ShippingRate {
  id: string
  label: string
  eta: string
  price: number
}

export interface MenuCategory {
  label: string
  /** The product whose photo represents the category. */
  thumb?: Product
  count: number
  highlight?: boolean
}

// --- Cart ---

/** One product in one color. Product details are looked up from the catalog, not stored. */
export interface CartItem {
  /** `${productId}:${color}`, see lineKey(). */
  key: string
  productId: string
  color: string
  quantity: number
}

export interface CartState {
  items: CartItem[]
  /** Normalized code, validated before it is stored. */
  discountCode: string | null
  note: string
  isOpen: boolean
}

export type CartAction =
  | { type: 'add'; productId: string; color: string; quantity?: number }
  | { type: 'setQuantity'; key: string; quantity: number }
  | { type: 'remove'; key: string }
  | { type: 'applyDiscount'; code: string }
  | { type: 'removeDiscount' }
  | { type: 'setNote'; note: string }
  | { type: 'clear' }
  | { type: 'open' }
  | { type: 'close' }

/** A cart item joined with its catalog product. */
export interface CartLine extends CartItem {
  product: Product
}

export interface AppliedDiscount {
  code: string
  description: string
  /** Amount taken off, in cents: 0 while the minimum spend isn't met. */
  amount: number
  /** How much more must be spent before the code takes effect, in cents. */
  shortfall: number
}

export type ApplyDiscountResult = { ok: true } | { ok: false; error: string }

export interface CartActions {
  addItem: (productId: string, color: string, quantity?: number) => void
  setQuantity: (key: string, quantity: number) => void
  removeItem: (key: string) => void
  setNote: (note: string) => void
  applyDiscount: (input: string) => ApplyDiscountResult
  removeDiscount: () => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
}

export interface CartContextValue extends CartActions {
  /** Empty until the catalog has loaded, even if there are saved items (see `hasPendingItems`). */
  lines: CartLine[]
  /** True when there are saved items that can't be shown because the catalog hasn't loaded. */
  hasPendingItems: boolean
  note: string
  isOpen: boolean
  /** Total number of units in the bag. */
  count: number
  /** Before discount, in cents. */
  bagTotal: number
  discount: AppliedDiscount | null
  /** After discount, in cents. */
  subtotal: number
}
