import { createContext } from 'react'
import type { ProductsContextValue } from '../types.ts'

// Provided by ProductsProvider; read it with the useProducts() hook.
export const ProductsContext = createContext<ProductsContextValue | null>(null)
