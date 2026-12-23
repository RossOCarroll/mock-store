// The product catalog, loaded from the Supabase `products` table (see supabase/migrations/).
// Components read it with useProducts() rather than calling fetchProducts() directly.
import type { ProductInsert, ProductWithVariantsRow } from '../lib/database.types.ts'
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

function toProduct(row: ProductWithVariantsRow): Product {
  // `colors` is free-form JSON in the database, and the UI relies on there being at least one.
  const colors: unknown = row.colors
  if (!Array.isArray(colors) || colors.length === 0 || !colors.every(isColor)) {
    throw new Error(`Product ${row.id} has invalid colors.`)
  }
  const variants = [...row.product_variants]
    .sort((a, b) => a.position - b.position)
    .map(({ color, size, stock }) => ({ color, size, stock }))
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
    variants,
    isForSale: row.in_stock,
    inStock: row.in_stock && variants.some((variant) => variant.stock > 0),
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from('products')
    .select('*, product_variants(*)')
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
    in_stock: draft.isForSale,
  }
  const { error } = await getSupabase().rpc('save_product', {
    p_id: existing?.id ?? null,
    p_product: row,
    // The difference from what the admin saw, so items sold in the meantime aren't put back.
    p_variants: draft.variants.map(({ color, size, stock }) => {
      const before = existing?.variants.find((variant) => variant.color === color && variant.size === size)?.stock ?? 0
      return { color, size, change: stock - before }
    }),
  })
  if (error) {
    await removeImage(newImage)
    throw new Error(`Could not save the product: ${error.message}`)
  }
  if (newImage) await removeImage(existing?.imagePath)
}

/** Admins only. Past orders keep their copy of the name and price. */
export async function deleteProduct(product: Product): Promise<void> {
  // .select().single() turns a delete that row-level security blocked into an error.
  const { error } = await getSupabase().from('products').delete().eq('id', product.id).select('id').single()
  if (error) throw new Error(`Could not delete the product: ${error.message}`)
  await removeImage(product.imagePath)
}

export function isOnSale(product: Product): product is Product & { compareAtPrice: number } {
  return product.compareAtPrice != null && product.compareAtPrice > product.price
}
