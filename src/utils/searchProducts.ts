import type { Product } from '../types.ts'

// Case-insensitive search over product name, category and description.
// Every word in the query must match somewhere, so "linen shirt" finds the linen shirt.
export function searchProducts(products: Product[], query: string): Product[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  return products.filter((product) => {
    const haystack = `${product.name} ${product.category} ${product.description}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}
