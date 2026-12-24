// Called by the store's checkout page, for a logged-in customer. The request body's `action` is:
//   start:   creates an unpaid order, which holds the stock, and returns the URL of Stripe's payment page
//   release: cancels the customer's unpaid order, when they come back without paying
// The order is only marked as paid by the stripe-webhook function.
import type Stripe from 'npm:stripe@23'
import { type AdminClient, cancelPendingOrder, createAdminClient, createStripe } from '../_shared/clients.ts'

// Where the store runs. Customers are only ever sent back to one of these.
const SITES = ['https://rossocarroll.github.io/mock-store/', 'http://localhost:5173/']
// Stripe's minimum is 30 minutes. The extra minute allows for clocks that differ a little.
const EXPIRES_AFTER_SECONDS = 31 * 60
const ONE_SIZE = 'One size'

/** A problem the customer should read. */
class CustomerError extends Error {}

interface OrderItem {
  product_name: string
  color: string
  size: string
  unit_price: number
  quantity: number
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin')
  const site = SITES.find((url) => new URL(url).origin === origin)
  const headers = {
    'access-control-allow-origin': site ? new URL(site).origin : 'null',
    'access-control-allow-headers': req.headers.get('access-control-request-headers') ?? '',
    'access-control-allow-methods': 'POST',
    vary: 'origin, access-control-request-headers',
  }
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers })

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (req.method !== 'POST' || !site) return reply({ error: 'Not allowed.' }, 403)

  try {
    const admin = createAdminClient()
    const token = req.headers.get('authorization')?.replace(/^Bearer /i, '') ?? ''
    const { data: auth } = await admin.auth.getUser(token)
    if (!auth.user) return reply({ error: 'Log in to place an order.' }, 401)

    const stripe = createStripe()
    const body = await req.json()

    // Also done before starting again, so one customer never holds stock for two unpaid orders.
    const paidOrderId = await releasePendingOrders(admin, stripe, auth.user.id)
    if (body.action === 'release') return reply({ paidOrderId })
    if (body.action === 'start') return reply({ url: await startCheckout(admin, stripe, auth.user, body.order, site) })
    return reply({ error: 'Unknown action.' }, 400)
  } catch (error) {
    if (error instanceof CustomerError) return reply({ error: error.message }, 400)
    console.error(error)
    return reply({ error: "We couldn't start the payment. Please try again." }, 500)
  }
})

/** Returns the id of an order that turns out to have been paid, if there is one. */
async function releasePendingOrders(admin: AdminClient, stripe: Stripe, userId: string): Promise<string | null> {
  const { data: orders, error } = await admin
    .from('orders')
    .select('id, stripe_session_id')
    .eq('user_id', userId)
    .eq('status', 'pending')
  if (error) throw error

  let paidOrderId: string | null = null
  for (const order of orders) {
    if (order.stripe_session_id) {
      // Close the payment page first, so it can't be paid after the stock is given back.
      let session = await stripe.checkout.sessions.retrieve(order.stripe_session_id)
      if (session.status === 'open') session = await stripe.checkout.sessions.expire(session.id)
      if (session.status === 'complete') {
        paidOrderId = order.id
        continue
      }
    }
    await cancelPendingOrder(admin, order.id)
  }
  return paidOrderId
}

// `input` comes from the browser. The create_order database function checks everything in it.
async function startCheckout(
  admin: AdminClient,
  stripe: Stripe,
  user: { id: string; email?: string },
  input: Record<string, unknown> | undefined,
  site: string,
): Promise<string> {
  const { data: orderId, error } = await admin.rpc('create_order', {
    p_user_id: user.id,
    p_items: input?.items,
    p_address: input?.address,
    p_shipping_method: input?.shippingMethod,
    p_discount_code: input?.discountCode ?? null,
    p_note: input?.note ?? '',
    p_expected_total: input?.expectedTotal,
  })
  if (error) {
    // P0001 is a message create_order() raised for the customer to read.
    if (error.code === 'P0001') throw new CustomerError(error.message)
    throw error
  }

  try {
    const { data: order, error: orderError } = await admin.from('orders').select('*, order_items(*)').eq('id', orderId).single()
    if (orderError) throw orderError

    // Stripe takes a discount as a coupon, so make one for exactly this order.
    const coupon =
      order.discount_amount > 0 &&
      (await stripe.coupons.create({
        name: order.discount_code,
        amount_off: order.discount_amount,
        currency: 'usd',
        duration: 'once',
        max_redemptions: 1,
      }))

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      // Cards are confirmed straight away, unlike some other payment methods.
      allowed_payment_method_types: ['card'],
      customer_email: user.email,
      client_reference_id: orderId,
      metadata: { order_id: orderId },
      payment_intent_data: { description: `Mock Store order #${order.number}`, metadata: { order_id: orderId } },
      line_items: order.order_items.map((item: OrderItem) => ({
        quantity: item.quantity,
        price_data: {
          currency: 'usd',
          unit_amount: item.unit_price,
          product_data: {
            name: item.product_name,
            description: item.size === ONE_SIZE ? item.color : `${item.color}, ${item.size}`,
          },
        },
      })),
      ...(coupon && { discounts: [{ coupon: coupon.id }] }),
      shipping_options: [
        {
          shipping_rate_data: {
            display_name: order.shipping_method === 'express' ? 'Express' : 'Standard',
            type: 'fixed_amount',
            fixed_amount: { amount: order.shipping_amount, currency: 'usd' },
          },
        },
      ],
      expires_at: Math.floor(Date.now() / 1000) + EXPIRES_AFTER_SECONDS,
      success_url: `${site}account?order=${orderId}`,
      cancel_url: `${site}checkout`,
    })

    const { error: saveError } = await admin.from('orders').update({ stripe_session_id: session.id }).eq('id', orderId)
    if (saveError || session.amount_total !== order.total || !session.url) {
      await stripe.checkout.sessions.expire(session.id)
      throw saveError ?? new Error(`Stripe's total ${session.amount_total} differs from the order's ${order.total}`)
    }
    return session.url
  } catch (error) {
    await cancelPendingOrder(admin, orderId)
    throw error
  }
}
