/** Turns typed dollars ("79" or "79.50") into cents, or null when it isn't a valid price. */
export function parsePrice(input: string): number | null {
  const value = input.trim()
  return /^\d{1,6}(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : null
}
