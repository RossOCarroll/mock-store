import { useState } from 'react'
import { ORDER_STATUSES, updateOrderStatus } from '../data/orders.ts'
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
    if (next === 'cancelled' && !window.confirm(`Cancel order #${order.number}? Its items go back in stock. This can't be undone.`)) return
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
        {ORDER_STATUSES.map((option) => (
          <option key={option} value={option}>
            {option[0].toUpperCase() + option.slice(1)}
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
