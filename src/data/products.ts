// The product catalog, loaded from the Supabase `products` table (see supabase/migrations/).
// Components read it with useProducts() rather than calling fetchProducts() directly.
import type { ProductInsert, ProductRow } from '../lib/database.types.ts'
import { getSupabase } from '../lib/supabase.ts'
import type { Color, Product, ProductDraft } from '../types.ts'
import { getImageUrl, removeImage, uploadImage } from './productImages.ts'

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
    image: row.image ? getImageUrl(row.image) : undefined,
    imagePath: row.image ?? undefined,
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
    .order('created_at')
    .order('id')
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
  if (error) throw new Error(`Could not load products: ${error.message}`)
  return data.map(toProduct)
}

/** Adds a product, or updates `existing`. Admins only. Without a `photo`, the current one is kept. */
export async function saveProduct(existing: Product | null, draft: ProductDraft, photo: File | null): Promise<void> {
  const newImage = photo ? await uploadImage(photo) : undefined
  const row: ProductInsert = {
    name: draft.name,
    price: draft.price,
    compare_at_price: draft.compareAtPrice ?? null,
    category: draft.category,
    description: draft.description,
    emoji: draft.emoji,
    image: newImage ?? existing?.imagePath ?? null,
    colors: draft.colors.map(({ name, hex }) => ({ name, hex })),
    rating: draft.rating,
    is_new: draft.isNew,
    in_stock: draft.inStock,
  }
  const table = getSupabase().from('products')
  // .select().single() turns a write that row-level security blocked into an error.
  const { error } = await (existing ? table.update(row).eq('id', existing.id) : table.insert(row)).select('id').single()
  if (error) {
    await removeImage(newImage)
    throw new Error(`Could not save the product: ${error.message}`)
  }
  if (newImage) await removeImage(existing?.imagePath)
}

/** Admins only. Past orders keep their copy of the name and price. */
export async function deleteProduct(product: Product): Promise<void> {
  const { error } = await getSupabase().from('products').delete().eq('id', product.id).select('id').single()
  if (error) throw new Error(`Could not delete the product: ${error.message}`)
  await removeImage(product.imagePath)
}

export function isOnSale(product: Product): product is Product & { compareAtPrice: number } {
  return product.compareAtPrice != null && product.compareAtPrice > product.price
}
