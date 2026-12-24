import { useEffect, useState } from 'react'
import { fetchOrder } from '../data/orders.ts'
import { clearPendingCheckout } from '../data/pendingCheckout.ts'
import { useCart } from '../hooks/useCart.ts'
import { useProducts } from '../hooks/useProducts.ts'

const CHECK_EVERY_MS = 1500
const MAX_CHECKS = 20

type Result = 'checking' | 'paid' | 'unpaid' | 'slow'

const MESSAGES: Record<Result, string> = {
  checking: 'Confirming your payment…',
  paid: 'Thank you! Your payment went through and your order has been placed.',
  unpaid: "This order wasn't paid, so it has been cancelled.",
  slow: 'Your payment is taking a while to confirm. Your order will show as placed below once it has. Refresh the page to check.',
}

interface PaymentResultProps {
  orderId: string
  /** Called when the order is known to be paid. Must be stable. */
  onPaid: () => void
}

// Shown when the customer returns from Stripe. Being sent back here doesn't prove they paid, so this waits
// for the order itself, which only Stripe's confirmation to our server changes (usually within seconds).
function PaymentResult({ orderId, onPaid }: PaymentResultProps) {
  const { clearCart } = useCart()
  const { refresh } = useProducts()
  const [result, setResult] = useState<Result>('checking')

  useEffect(() => {
    let isStale = false
    let timer: ReturnType<typeof setTimeout>

    const check = async (checksLeft: number) => {
      // A failed check just counts as "not known yet".
      const order = await fetchOrder(orderId).catch((error: unknown) => void console.error(error))
      if (isStale) return
      if (order && order.status !== 'pending') {
        clearPendingCheckout()
        setResult(order.status === 'cancelled' ? 'unpaid' : 'paid')
        if (order.status !== 'cancelled') {
          clearCart()
          onPaid()
        }
        refresh().catch((error: unknown) => console.error(error))
      } else if (checksLeft > 0) {
        timer = setTimeout(check, CHECK_EVERY_MS, checksLeft - 1)
      } else {
        setResult('slow')
      }
    }
    check(MAX_CHECKS)

    return () => {
      isStale = true
      clearTimeout(timer)
    }
  }, [orderId, clearCart, onPaid, refresh])

  return (
    <p className="page__notice" role="status" data-testid={`payment-${result}`}>
      {MESSAGES[result]}
    </p>
  )
}

export default PaymentResult
