import { useState } from 'react'
import { getStatusOptions, STATUS_LABELS, updateOrderStatus } from '../data/orders.ts'
import { useProducts } from '../hooks/useProducts.ts'
import type { Order, OrderStatus } from '../types.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'

// Admin control that saves as soon as a new status is picked.
function OrderStatusSelect({ order }: { order: Order }) {
  const { refresh } = useProducts()
  const [status, setStatus] = useState(order.status)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  const onChange = async (next: OrderStatus) => {
    const refundNote = status === 'pending' ? '' : ' To refund the payment, use the Stripe dashboard.'
    const question = `Cancel order #${order.number}? Its items go back in stock.${refundNote} This can't be undone.`
    if (next === 'cancelled' && !window.confirm(question)) return
    setError('')
    setIsBusy(true)
    try {
      await updateOrderStatus(order.id, next)
      setStatus(next)
      // Cancelling puts items back in stock.
      if (next === 'cancelled') refresh().catch((cause: unknown) => console.error(cause))
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div>
      <select
        className="field__input"
        aria-label={`Status of order ${order.number}`}
        value={status}
        disabled={isBusy || status === 'cancelled'}
        onChange={(event) => onChange(event.target.value as OrderStatus)}
        data-testid={`order-status-${order.number}`}
      >
        {getStatusOptions(status).map((option) => (
          <option key={option} value={option}>
            {STATUS_LABELS[option]}
          </option>
        ))}
      </select>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default OrderStatusSelect
