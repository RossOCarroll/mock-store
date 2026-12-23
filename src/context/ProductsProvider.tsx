import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchProducts } from '../data/products.ts'
import type { Product, ProductsContextValue, ProductsStatus } from '../types.ts'
import { ProductsContext } from './productsContext.ts'

// Loads the catalog once and shares it with the whole store.
function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [status, setStatus] = useState<ProductsStatus>('loading')
  // Bumped by retry() to run the fetch again.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isStale = false
    fetchProducts().then(
      (loaded) => {
        if (isStale) return
        setProducts(loaded)
        setStatus('ready')
      },
      (error: unknown) => {
        if (isStale) return
        console.error(error)
        setStatus('error')
      },
    )
    return () => {
      isStale = true
    }
  }, [attempt])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const refresh = useCallback(async () => {
    const loaded = await fetchProducts()
    setProducts(loaded)
    setStatus('ready')
    return loaded
  }, [])

  const value = useMemo<ProductsContextValue>(
    () => ({ products, productsById: new Map(products.map((p) => [p.id, p])), status, retry, refresh }),
    [products, status, retry, refresh],
  )

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export default ProductsProvider
