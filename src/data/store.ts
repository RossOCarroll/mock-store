// Store-wide settings. Money values are in cents, like product prices.
import type { ShippingRate } from '../types.ts'

export const FREE_SHIPPING_THRESHOLD = 15000

export const SHIPPING_RATES: ShippingRate[] = [
  { id: 'standard', label: 'Standard', eta: '3–5 business days', price: 1000 },
  { id: 'express', label: 'Express', eta: '1–2 business days', price: 2500 },
]
