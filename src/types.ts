// Domain types shared across the store. Money is always an integer number of cents.

export interface Color {
  name: string
  hex: string
}

/** One color and size of a product. */
export interface Variant {
  color: string
  size: string
  /** How many are left. */
  stock: number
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
  /** URL of a square photo showing the first color. */
  image?: string
  /** Where that photo is stored (see productImages.ts). */
  imagePath?: string
  /** Swatches; the first one is the default selection. */
  colors: Color[]
  rating: number
  isNew: boolean
  /** Every color and size, with sizes in display order. */
  variants: Variant[]
  /** Turned off by an admin to stop selling it, whatever the stock. */
  isForSale: boolean
  /** For sale, with at least one variant left. */
  inStock: boolean
}

/** What an admin fills in. The photo is handled separately. */
export type ProductDraft = Omit<Product, 'id' | 'image' | 'imagePath' | 'inStock'>

export type ProductsStatus = 'loading' | 'ready' | 'error'

export interface ProductsContextValue {
  /** Empty until `status` is 'ready'. */
  products: Product[]
  productsById: ReadonlyMap<string, Product>
  status: ProductsStatus
  /** Loads the catalog again after an error. */
  retry: () => void
  /** Reloads in the background, keeping the current products on screen, and returns the new ones. */
  refresh: () => Promise<Product[]>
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
  /** Its place in the URL: /shop/{slug}. */
  slug: string
  label: string
  products: Product[]
  highlight?: boolean
}

// --- Cart ---

/** One product in one color and size. Product details are looked up from the catalog, not stored. */
export interface CartItem {
  /** `${productId}:${color}:${size}`, see lineKey(). */
  key: string
  productId: string
  color: string
  size: string
  quantity: number
}

/** The part of the cart that is stored, in this browser and in the customer's account. */
export interface SavedCart {
  items: CartItem[]
  /** Normalized code, validated before it is stored. */
  discountCode: string | null
  note: string
}

export interface CartState extends SavedCart {
  isOpen: boolean
  /** The customer this cart belongs to, or null for a guest's. */
  ownerId: string | null
  /** True when there are changes that aren't in the customer's account yet. */
  isDirty: boolean
}

export type CartAction =
  | { type: 'add'; productId: string; color: string; size: string; quantity?: number }
  | { type: 'setQuantity'; key: string; quantity: number }
  | { type: 'remove'; key: string }
  | { type: 'applyDiscount'; code: string }
  | { type: 'removeDiscount' }
  | { type: 'setNote'; note: string }
  | { type: 'clear' }
  | { type: 'open' }
  | { type: 'close' }
  /** The customer's saved cart has loaded. */
  | { type: 'loggedIn'; userId: string; saved: SavedCart }
  | { type: 'loggedOut' }
  /** `saved` is what was sent, to tell whether anything changed since. */
  | { type: 'saved'; saved: SavedCart }

/** A cart item joined with its catalog product. `quantity` is never more than what's left. */
export interface CartLine extends CartItem {
  product: Product
  stock: number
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
  addItem: (productId: string, color: string, size: string, quantity?: number) => void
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

// --- Accounts and orders ---

export interface AuthUser {
  id: string
  email: string
}

export interface AuthContextValue {
  user: AuthUser | null
  /** True until we know whether someone is logged in. */
  isLoading: boolean
  isAdmin: boolean
  isAdminLoading: boolean
  /** These reject with a message that can be shown to the customer. */
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  signOut: () => Promise<void>
}

/** 'pending' is waiting for payment. */
export type OrderStatus = 'pending' | 'placed' | 'shipped' | 'delivered' | 'cancelled'

export interface Address {
  fullName: string
  line1: string
  line2: string
  city: string
  region: string
  postalCode: string
  country: string
}

/** Copied from the product when the order was placed. */
export interface OrderItem {
  id: number
  productName: string
  color: string
  size: string
  unitPrice: number
  quantity: number
}

export interface Order {
  id: string
  /** Shown to customers, e.g. #1001. */
  number: number
  email: string
  status: OrderStatus
  createdAt: string
  address: Address
  note: string
  discountCode: string | null
  bagTotal: number
  discountAmount: number
  shippingAmount: number
  total: number
  items: OrderItem[]
}
