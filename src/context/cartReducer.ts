// Pure cart state logic, kept separate from React so it is easy to test.
// A cart line is one product in one color and size: { key, productId, color, size, quantity }.
// Product details (name, price, ...) are looked up from the catalog, not stored here.
import type { CartAction, CartItem, CartState } from '../types.ts'

export const MAX_QUANTITY = 10
export const MAX_NOTE_LENGTH = 500

export const initialCartState: CartState = {
  items: [],
  discountCode: null,
  note: '',
  isOpen: false,
  ownerId: null,
  isDirty: false,
}

export function lineKey(productId: string, color: string, size: string): string {
  return `${productId}:${color}:${size}`
}

function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(0, Math.floor(quantity)))
}

// Adds the quantities of items that are in both carts.
function mergeItems(saved: CartItem[], guest: CartItem[]): CartItem[] {
  const merged = new Map(saved.map((item) => [item.key, item]))
  for (const item of guest) {
    const quantity = clampQuantity((merged.get(item.key)?.quantity ?? 0) + item.quantity)
    merged.set(item.key, { ...item, quantity })
  }
  return [...merged.values()]
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  const next = reduce(state, action)
  switch (action.type) {
    case 'open':
    case 'close':
    case 'loggedIn':
    case 'loggedOut':
    case 'saved':
      return next
    default:
      return { ...next, isDirty: true }
  }
}

function reduce(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const { productId, color, size, quantity = 1 } = action
      const key = lineKey(productId, color, size)
      const existing = state.items.find((item) => item.key === key)
      const items = existing
        ? state.items.map((item) =>
            item.key === key ? { ...item, quantity: clampQuantity(item.quantity + quantity) } : item,
          )
        : [...state.items, { key, productId, color, size, quantity: clampQuantity(quantity) }]
      return { ...state, items, isOpen: true }
    }

    case 'setQuantity': {
      const quantity = clampQuantity(action.quantity)
      const items =
        quantity === 0
          ? state.items.filter((item) => item.key !== action.key)
          : state.items.map((item) => (item.key === action.key ? { ...item, quantity } : item))
      return { ...state, items }
    }

    case 'remove':
      return { ...state, items: state.items.filter((item) => item.key !== action.key) }

    // The code is validated by the caller (see CartProvider) before it is stored.
    case 'applyDiscount':
      return { ...state, discountCode: action.code }

    case 'removeDiscount':
      return { ...state, discountCode: null }

    case 'setNote':
      return { ...state, note: action.note.slice(0, MAX_NOTE_LENGTH) }

    case 'clear':
      return { ...state, items: [], discountCode: null, note: '' }

    case 'open':
      return { ...state, isOpen: true }

    case 'close':
      return { ...state, isOpen: false }

    case 'loggedIn': {
      const { userId, saved } = action
      const isOwn = state.ownerId === userId
      // Changes made here that never reached the account are the newest version.
      if (isOwn && state.isDirty) return state
      if (state.ownerId === null && (state.items.length > 0 || state.discountCode || state.note)) {
        return {
          ...state,
          items: mergeItems(saved.items, state.items),
          discountCode: state.discountCode ?? saved.discountCode,
          note: state.note || saved.note,
          ownerId: userId,
          isDirty: true,
        }
      }
      return { ...state, ...saved, ownerId: userId, isDirty: false }
    }

    case 'loggedOut':
      return state.ownerId === null ? state : initialCartState

    case 'saved': {
      const { items, discountCode, note } = action.saved
      const isUnchanged = state.items === items && state.discountCode === discountCode && state.note === note
      return isUnchanged ? { ...state, isDirty: false } : state
    }

    default:
      return state
  }
}
