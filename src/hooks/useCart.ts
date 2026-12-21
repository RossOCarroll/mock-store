import { useContext } from 'react'
import { CartContext } from '../context/cartContext.ts'
import type { CartContextValue } from '../types.ts'

export function useCart(): CartContextValue {
  const cart = useContext(CartContext)
  if (!cart) {
    throw new Error('useCart must be used inside <CartProvider>')
  }
  return cart
}
