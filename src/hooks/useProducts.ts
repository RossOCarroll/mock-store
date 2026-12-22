import { useContext } from 'react'
import { ProductsContext } from '../context/productsContext.ts'
import type { ProductsContextValue } from '../types.ts'

export function useProducts(): ProductsContextValue {
  const value = useContext(ProductsContext)
  if (!value) {
    throw new Error('useProducts must be used inside <ProductsProvider>')
  }
  return value
}
