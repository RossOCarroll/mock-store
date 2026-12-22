import { useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { findDiscount, getDiscountAmount, normalizeCode } from '../data/discounts.ts'
import { useProducts } from '../hooks/useProducts.ts'
import type { CartActions, CartContextValue, CartItem, CartLine, CartState } from '../types.ts'
import { CartContext } from './cartContext.ts'
import { cartReducer, initialCartState, MAX_NOTE_LENGTH } from './cartReducer.ts'

const STORAGE_KEY = 'mock-store-cart'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// localStorage is untrusted input: keep only well-formed items.
// Whether each product can still be bought is checked once the catalog has loaded (see `lines`).
function isValidItem(item: unknown): item is CartItem {
  return (
    isRecord(item) &&
    typeof item.key === 'string' &&
    typeof item.productId === 'string' &&
    typeof item.color === 'string' &&
    Number.isInteger(item.quantity) &&
    (item.quantity as number) > 0
  )
}

// Restores the saved cart, dropping anything malformed.
// Accepts the older format too (a bare array of items).
function loadInitialState(): CartState {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!parsed) return initialCartState
    const saved: Record<string, unknown> = Array.isArray(parsed) ? { items: parsed } : isRecord(parsed) ? parsed : {}
    return {
      ...initialCartState,
      items: Array.isArray(saved.items) ? saved.items.filter(isValidItem) : [],
      discountCode: typeof saved.discountCode === 'string' && findDiscount(saved.discountCode) ? saved.discountCode : null,
      note: typeof saved.note === 'string' ? saved.note.slice(0, MAX_NOTE_LENGTH) : '',
    }
  } catch {
    return initialCartState
  }
}

function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialState)
  const { items, discountCode, note, isOpen } = state
  const { productsById, status } = useProducts()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, discountCode, note }))
    } catch {
      // Storage can be full or blocked (e.g. private browsing). The cart still works for this visit.
    }
  }, [items, discountCode, note])

  const actions = useMemo<CartActions>(
    () => ({
      addItem: (productId, color, quantity = 1) => dispatch({ type: 'add', productId, color, quantity }),
      setQuantity: (key, quantity) => dispatch({ type: 'setQuantity', key, quantity }),
      removeItem: (key) => dispatch({ type: 'remove', key }),
      setNote: (value) => dispatch({ type: 'setNote', note: value }),
      removeDiscount: () => dispatch({ type: 'removeDiscount' }),
      clearCart: () => dispatch({ type: 'clear' }),
      openCart: () => dispatch({ type: 'open' }),
      closeCart: () => dispatch({ type: 'close' }),
      // Returns { ok: true } or { ok: false, error } so the form can show a message.
      applyDiscount: (input) => {
        const code = normalizeCode(input)
        if (!code) return { ok: false, error: 'Enter a discount code.' }
        if (!findDiscount(code)) return { ok: false, error: `"${input.trim()}" isn't a valid code.` }
        dispatch({ type: 'applyDiscount', code })
        return { ok: true }
      },
    }),
    [],
  )

  const value = useMemo<CartContextValue>(() => {
    // Items whose product has sold out or left the catalog are skipped.
    const lines = items.flatMap((item): CartLine[] => {
      const product = productsById.get(item.productId)
      return product?.inStock ? [{ ...item, product }] : []
    })
    const bagTotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
    const discountInfo = discountCode ? findDiscount(discountCode) : null
    const discountAmount = getDiscountAmount(discountInfo, bagTotal)

    return {
      ...actions,
      lines,
      hasPendingItems: status !== 'ready' && items.length > 0,
      note,
      isOpen,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      bagTotal,
      discount:
        discountCode && discountInfo
          ? {
              code: discountCode,
              description: discountInfo.description,
              amount: discountAmount,
              // Set when the code is applied but its minimum spend isn't met yet.
              shortfall: discountInfo.minSubtotal ? Math.max(0, discountInfo.minSubtotal - bagTotal) : 0,
            }
          : null,
      subtotal: bagTotal - discountAmount,
    }
  }, [items, discountCode, note, isOpen, actions, productsById, status])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default CartProvider
