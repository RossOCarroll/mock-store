import { createClient } from 'npm:@supabase/supabase-js@2'
import Stripe from 'npm:stripe@23'

export function requireEnv(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing the ${name} secret`)
  return value
}

/** Full access to the database, bypassing row-level security. Supabase provides the key. */
export function createAdminClient() {
  const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS')
  const key = (secretKeys && JSON.parse(secretKeys).default) || requireEnv('SUPABASE_SERVICE_ROLE_KEY')
  return createClient(requireEnv('SUPABASE_URL'), key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export type AdminClient = ReturnType<typeof createAdminClient>

export function createStripe(): Stripe {
  const key = requireEnv('STRIPE_SECRET_KEY')
  // This is a demo store that ships nothing, so make sure it can never take real money.
  if (!/^(sk|rk)_test_/.test(key)) throw new Error('STRIPE_SECRET_KEY must be a test mode key (sk_test_...)')
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient() })
}

/** Cancels an order that hasn't been paid, which puts its items back in stock (a database trigger). */
export async function cancelPendingOrder(admin: AdminClient, orderId: string): Promise<void> {
  const { error } = await admin.from('orders').update({ status: 'cancelled' }).eq('id', orderId).eq('status', 'pending')
  if (error) throw error
}
