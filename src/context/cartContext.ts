import { createContext } from 'react'
import type { CartContextValue } from '../types.ts'

// Provided by CartProvider; read it with the useCart() hook.
export const CartContext = createContext<CartContextValue | null>(null)
