// The product catalog, loaded from the Supabase `products` table (see supabase/migrations/).
// Components read it with useProducts() rather than calling fetchProducts() directly.
import type { ProductRow } from '../lib/database.types.ts'
import { getSupabase } from '../lib/supabase.ts'
import type { Color, Product } from '../types.ts'

const TIMEOUT_MS = 10_000

function isColor(value: unknown): value is Color {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'hex' in value &&
    typeof value.hex === 'string'
  )
}

function toProduct(row: ProductRow): Product {
  // `colors` is free-form JSON in the database, and the UI relies on there being at least one.
  const colors: unknown = row.colors
  if (!Array.isArray(colors) || colors.length === 0 || !colors.every(isColor)) {
    throw new Error(`Product ${row.id} has invalid colors.`)
  }
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    compareAtPrice: row.compare_at_price ?? undefined,
    category: row.category,
    description: row.description,
    emoji: row.emoji,
    image: row.image ?? undefined,
    colors,
    rating: row.rating,
    isNew: row.is_new,
    inStock: row.in_stock,
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from('products')
    .select('*')
    .order('id')
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
  if (error) throw new Error(`Could not load products: ${error.message}`)
  return data.map(toProduct)
}

export function isOnSale(product: Product): product is Product & { compareAtPrice: number } {
  return product.compareAtPrice != null && product.compareAtPrice > product.price
}
