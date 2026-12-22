import { useState } from 'react'
import { ORDER_STATUSES, updateOrderStatus } from '../data/orders.ts'
import type { Order, OrderStatus } from '../types.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'

// Admin control that saves as soon as a new status is picked.
function OrderStatusSelect({ order }: { order: Order }) {
  const [status, setStatus] = useState(order.status)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  const onChange = async (next: OrderStatus) => {
    setError('')
    setIsBusy(true)
    try {
      await updateOrderStatus(order.id, next)
      setStatus(next)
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
        disabled={isBusy}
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
