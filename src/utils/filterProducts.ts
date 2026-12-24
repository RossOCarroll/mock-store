import type { Product } from '../types.ts'
import { ONE_SIZE } from './variants.ts'

export const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
] as const

export type SortId = (typeof SORT_OPTIONS)[number]['id']

export interface ProductFilters {
  /** Products with any of these sizes in stock; empty for all. */
  sizes: string[]
  inStockOnly: boolean
  sort: SortId
}

const compare: Record<Exclude<SortId, 'newest'>, (a: Product, b: Product) => number> = {
  featured: (a, b) => b.rating - a.rating,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
}

export function filterProducts(products: Product[], { sizes, inStockOnly, sort }: ProductFilters): Product[] {
  const matches = products.filter(
    (product) =>
      (!inStockOnly || product.inStock) &&
      (sizes.length === 0 ||
        (product.isForSale && product.variants.some((variant) => variant.stock > 0 && sizes.includes(variant.size)))),
  )
  // The catalog is ordered oldest first.
  return sort === 'newest' ? matches.reverse() : matches.sort(compare[sort])
}

/** Every size the products come in, to offer as filters. */
export function getSizeOptions(products: Product[]): string[] {
  const sizes = products.flatMap((product) => product.variants.map((variant) => variant.size))
  return [...new Set(sizes)].filter((size) => size !== ONE_SIZE)
}
