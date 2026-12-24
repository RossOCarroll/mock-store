// Remembers, in this tab only, that the customer went to Stripe to pay and what they had filled in.
// If they come back without paying, CheckoutPage uses it to release the order and refill the form.
import type { Address } from '../types.ts'

const STORAGE_KEY = 'mock-store-checkout'

export interface PendingCheckout {
  address: Address
  shippingMethod: string
}

export function savePendingCheckout(checkout: PendingCheckout): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(checkout))
  } catch {
    // Storage can be blocked. The unpaid order is then released when it expires.
  }
}

export function readPendingCheckout(): PendingCheckout | null {
  try {
    // Only ever written by savePendingCheckout().
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as PendingCheckout | null
  } catch {
    return null
  }
}

export function clearPendingCheckout(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing was stored either.
  }
}
