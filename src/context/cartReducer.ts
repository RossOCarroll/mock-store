// Pure cart state logic, kept separate from React so it is easy to test.
// A cart line is one product in one color: { key, productId, color, quantity }.
// Product details (name, price, ...) are looked up from the catalog, not stored here.
import type { CartAction, CartState } from '../types.ts'

export const MAX_QUANTITY = 10
export const MAX_NOTE_LENGTH = 500

export const initialCartState: CartState = { items: [], discountCode: null, note: '', isOpen: false }

export function lineKey(productId: string, color: string): string {
  return `${productId}:${color}`
}

function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(0, Math.floor(quantity)))
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const { productId, color, quantity = 1 } = action
      const key = lineKey(productId, color)
      const existing = state.items.find((item) => item.key === key)
      const items = existing
        ? state.items.map((item) =>
            item.key === key ? { ...item, quantity: clampQuantity(item.quantity + quantity) } : item,
          )
        : [...state.items, { key, productId, color, quantity: clampQuantity(quantity) }]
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

    default:
      return state
  }
}
