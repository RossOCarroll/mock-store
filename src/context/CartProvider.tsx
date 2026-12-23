import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { fetchCart, saveCart } from '../data/carts.ts'
import { findDiscount, getDiscountAmount, normalizeCode } from '../data/discounts.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useProducts } from '../hooks/useProducts.ts'
import type { CartActions, CartContextValue, CartItem, CartLine, CartState } from '../types.ts'
import { getStock } from '../utils/variants.ts'
import { CartContext } from './cartContext.ts'
import { cartReducer, initialCartState, MAX_NOTE_LENGTH } from './cartReducer.ts'

const STORAGE_KEY = 'mock-store-cart'
const SAVE_DELAY_MS = 400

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
    // Missing in bags saved before there were sizes.
    typeof item.size === 'string' &&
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
      ownerId: typeof saved.ownerId === 'string' ? saved.ownerId : null,
      isDirty: saved.isDirty === true,
    }
  } catch {
    return initialCartState
  }
}

function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialState)
  const { items, discountCode, note, isOpen, ownerId, isDirty } = state
  const { user, isLoading: isAuthLoading } = useAuth()
  const userId = user?.id
  // The customer whose saved cart has been loaded, so it's safe to save over it.
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const { productsById, status } = useProducts()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, discountCode, note, ownerId, isDirty }))
    } catch {
      // Storage can be full or blocked (e.g. private browsing). The cart still works for this visit.
    }
  }, [items, discountCode, note, ownerId, isDirty])

  // Load the saved cart on login, and don't leave a customer's bag behind on logout.
  useEffect(() => {
    if (isAuthLoading) return
    if (!userId) {
      dispatch({ type: 'loggedOut' })
      return
    }
    let isStale = false
    fetchCart(userId).then(
      (saved) => {
        if (isStale) return
        dispatch({ type: 'loggedIn', userId, saved })
        setLoadedUserId(userId)
      },
      // The bag still works in this browser, and loading is tried again on the next visit.
      (error: unknown) => console.error(error),
    )
    return () => {
      isStale = true
      setLoadedUserId(null)
    }
  }, [userId, isAuthLoading])

  // Save changes to the customer's account shortly after the last one.
  useEffect(() => {
    if (!isDirty || !userId || ownerId !== userId || loadedUserId !== userId) return
    const saved = { items, discountCode, note }
    const timer = setTimeout(() => {
      saveCart(saved).then(
        () => dispatch({ type: 'saved', saved }),
        // Still marked as changed, so it's saved with the next change or on the next visit.
        (error: unknown) => console.error(error),
      )
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [items, discountCode, note, isDirty, userId, ownerId, loadedUserId])

  const actions = useMemo<CartActions>(
    () => ({
      addItem: (productId, color, size, quantity = 1) => dispatch({ type: 'add', productId, color, size, quantity }),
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
    // Items that have sold out or left the catalog are skipped, and quantities are limited to what's left.
    const lines = items.flatMap((item): CartLine[] => {
      const product = productsById.get(item.productId)
      const stock = product ? getStock(product, item.color, item.size) : 0
      return product && stock > 0 ? [{ ...item, product, stock, quantity: Math.min(item.quantity, stock) }] : []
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
