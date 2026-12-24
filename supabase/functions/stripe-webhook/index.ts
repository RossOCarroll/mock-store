// Called by Stripe when a payment page is paid or expires. This is the only thing that marks orders as paid.
// In Stripe, send it the events checkout.session.completed and checkout.session.expired.
import Stripe from 'npm:stripe@23'
import { cancelPendingOrder, createAdminClient, createStripe, requireEnv } from '../_shared/clients.ts'

const cryptoProvider = Stripe.createSubtleCryptoProvider()

Deno.serve(async (req) => {
  let stripe: Stripe
  let event: Stripe.Event
  try {
    stripe = createStripe()
    const secret = requireEnv('STRIPE_WEBHOOK_SECRET')
    const signature = req.headers.get('stripe-signature') ?? ''
    // The signature proves that the request comes from Stripe. It covers the exact text of the body.
    event = await stripe.webhooks.constructEventAsync(await req.text(), signature, secret, undefined, cryptoProvider)
  } catch (error) {
    // Only the message: Stripe's error object also holds the whole request, with the customer's details.
    console.error('Refused a webhook:', error instanceof Error ? error.message : 'unknown error')
    return new Response('Could not verify the request', { status: 400 })
  }

  try {
    const admin = createAdminClient()
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      const orderId = session.metadata?.order_id
      if (orderId && session.payment_status === 'paid') {
        const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
        const { data: result, error } = await admin.rpc('mark_order_paid', {
          p_order_id: orderId,
          p_payment_intent_id: paymentIntentId,
        })
        if (error) throw error
        // An admin cancelled the order while the customer was paying. The key prevents a second refund if Stripe retries.
        if (result === 'cancelled') {
          await stripe.refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey: `refund-${orderId}` })
        }
      }
    } else if (event.type === 'checkout.session.expired') {
      const orderId = event.data.object.metadata?.order_id
      if (orderId) await cancelPendingOrder(admin, orderId)
    }
    return Response.json({ received: true })
  } catch (error) {
    // Anything but a 2xx makes Stripe try again later.
    console.error(error)
    return new Response('Could not process the event', { status: 500 })
  }
})
