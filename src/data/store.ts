// Store-wide settings. Money values are in cents, like product prices.
// create_order() in supabase/migrations/ has the same shipping prices, so change both together.
import type { ShippingRate } from '../types.ts'

export const FREE_SHIPPING_THRESHOLD = 15000

export const SHIPPING_RATES: ShippingRate[] = [
  { id: 'standard', label: 'Standard', eta: '3–5 business days', price: 1000 },
  { id: 'express', label: 'Express', eta: '1–2 business days', price: 2500 },
]

/** `subtotal` is after any discount. Standard shipping is free from FREE_SHIPPING_THRESHOLD. */
export function getShippingPrice(rateId: string, subtotal: number): number {
  if (rateId === 'standard' && subtotal >= FREE_SHIPPING_THRESHOLD) return 0
  return SHIPPING_RATES.find((rate) => rate.id === rateId)?.price ?? 0
}
