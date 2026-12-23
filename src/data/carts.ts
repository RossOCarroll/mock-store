// A logged-in customer's saved cart. CartProvider decides when to load and save it.
import { lineKey } from '../context/cartReducer.ts'
import { getSupabase } from '../lib/supabase.ts'
import type { SavedCart } from '../types.ts'

export async function fetchCart(userId: string): Promise<SavedCart> {
  const { data, error } = await getSupabase()
    .from('carts')
    .select('discount_code, note, cart_items(product_id, color, size, quantity, position)')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(`Could not load the saved bag: ${error.message}`)
  if (!data) return { items: [], discountCode: null, note: '' }
  return {
    items: [...data.cart_items]
      .sort((a, b) => a.position - b.position)
      .map(({ product_id, color, size, quantity }) => ({
        key: lineKey(product_id, color, size),
        productId: product_id,
        color,
        size,
        quantity,
      })),
    discountCode: data.discount_code,
    note: data.note,
  }
}

export async function saveCart({ items, discountCode, note }: SavedCart): Promise<void> {
  const { error } = await getSupabase().rpc('save_cart', {
    p_items: items.map(({ productId, color, size, quantity }) => ({ product_id: productId, color, size, quantity })),
    p_discount_code: discountCode,
    p_note: note,
  })
  if (error) throw new Error(`Could not save the bag: ${error.message}`)
}
