import type { Discount } from '../types.ts'

// Demo discount codes, for the bag's preview. Amounts are in cents.
// Orders use the database's discount_codes table, so change both together.
export const DISCOUNT_CODES: Record<string, Discount> = {
  WELCOME10: { description: '10% off your order', percentOff: 10 },
  SUMMER25: { description: '$25 off orders over $150', amountOff: 2500, minSubtotal: 15000 },
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase()
}

export function findDiscount(code: string): Discount | null {
  return DISCOUNT_CODES[normalizeCode(code)] ?? null
}

// How much a discount takes off `subtotal`: 0 if its minimum spend isn't met.
export function getDiscountAmount(discount: Discount | null, subtotal: number): number {
  if (!discount) return 0
  if (discount.minSubtotal && subtotal < discount.minSubtotal) return 0
  if ('percentOff' in discount) return Math.round((subtotal * discount.percentOff) / 100)
  return Math.min(subtotal, discount.amountOff)
}
