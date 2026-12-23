import type { Product } from '../types.ts'

/** The size of products that don't come in sizes. It isn't shown to customers. */
export const ONE_SIZE = 'One size'

/** e.g. "Sage, M", or just "Sage" for a product without sizes. */
export function formatOptions(color: string, size: string): string {
  return size === ONE_SIZE ? color : `${color}, ${size}`
}

/** The product's sizes in display order. */
export function getSizes(product: Product): string[] {
  return [...new Set(product.variants.map((variant) => variant.size))]
}

export function hasSizes(product: Product): boolean {
  return product.variants.some((variant) => variant.size !== ONE_SIZE)
}

/** How many are left to buy. Without a size, of all sizes in that color together. */
export function getStock(product: Product, color: string, size?: string): number {
  if (!product.isForSale) return 0
  return product.variants
    .filter((variant) => variant.color === color && (size === undefined || variant.size === size))
    .reduce((sum, variant) => sum + variant.stock, 0)
}
