// Demo discount codes. Amounts are in cents.
export const DISCOUNT_CODES = {
  WELCOME10: { description: '10% off your order', percentOff: 10 },
  SUMMER25: { description: '$25 off orders over $150', amountOff: 2500, minSubtotal: 15000 },
}

export function normalizeCode(code) {
  return code.trim().toUpperCase()
}

export function findDiscount(code) {
  return DISCOUNT_CODES[normalizeCode(code)] ?? null
}

// How much a discount takes off `subtotal`: 0 if its minimum spend isn't met.
export function getDiscountAmount(discount, subtotal) {
  if (!discount) return 0
  if (discount.minSubtotal && subtotal < discount.minSubtotal) return 0
  if (discount.percentOff) return Math.round((subtotal * discount.percentOff) / 100)
  return Math.min(subtotal, discount.amountOff)
}
