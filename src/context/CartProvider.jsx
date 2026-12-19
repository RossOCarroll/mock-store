import { useEffect, useMemo, useReducer } from 'react'
import { findDiscount, getDiscountAmount, normalizeCode } from '../data/discounts.js'
import { productsById } from '../data/products.js'
import { CartContext } from './cartContext.js'
import { cartReducer, initialCartState, MAX_NOTE_LENGTH } from './cartReducer.js'

const STORAGE_KEY = 'mock-store-cart'

function isValidItem(item) {
  return (
    item &&
    typeof item.key === 'string' &&
    productsById.get(item.productId)?.inStock &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  )
}

// Restores the saved cart, dropping anything malformed or no longer purchasable.
// Accepts the older format too (a bare array of items).
function loadInitialState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!parsed) return initialCartState
    const saved = Array.isArray(parsed) ? { items: parsed } : parsed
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

function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialState)
  const { items, discountCode, note, isOpen } = state

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, discountCode, note }))
    } catch {
      // Storage can be full or blocked (e.g. private browsing). The cart still works for this visit.
    }
  }, [items, discountCode, note])

  const actions = useMemo(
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

  const value = useMemo(() => {
    const lines = items.map((item) => ({ ...item, product: productsById.get(item.productId) }))
    const bagTotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
    const discountInfo = discountCode ? findDiscount(discountCode) : null
    const discountAmount = getDiscountAmount(discountInfo, bagTotal)

    return {
      ...actions,
      lines,
      note,
      isOpen,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      bagTotal,
      discount: discountInfo && {
        code: discountCode,
        description: discountInfo.description,
        amount: discountAmount,
        // Set when the code is applied but its minimum spend isn't met yet.
        shortfall: discountInfo.minSubtotal ? Math.max(0, discountInfo.minSubtotal - bagTotal) : 0,
      },
      subtotal: bagTotal - discountAmount,
    }
  }, [items, discountCode, note, isOpen, actions])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default CartProvider
