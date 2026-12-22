import { useEffect, useState, type ReactNode } from 'react'
import { fetchOrders } from '../data/orders.ts'
import type { Order } from '../types.ts'
import OrderCard from './OrderCard.tsx'

interface OrderListProps {
  /** Whose orders to show; leave out for everyone's (admins only). */
  userId?: string
  emptyMessage: string
  renderStatus?: (order: Order) => ReactNode
}

// Loads and lists orders. Give it a `key` of the user so it starts fresh for someone else.
function OrderList({ userId, emptyMessage, renderStatus }: OrderListProps) {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isStale = false
    fetchOrders(userId).then(
      (loaded) => {
        if (!isStale) setOrders(loaded)
      },
      (error: unknown) => {
        console.error(error)
        if (!isStale) setHasError(true)
      },
    )
    return () => {
      isStale = true
    }
  }, [userId])

  if (hasError) return <p role="alert">We couldn't load the orders. Refresh the page to try again.</p>
  if (!orders) return <p role="status">Loading orders…</p>
  if (orders.length === 0) return <p data-testid="orders-empty">{emptyMessage}</p>

  return (
    <div data-testid="orders">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} showCustomer={!userId} statusControl={renderStatus?.(order)} />
      ))}
    </div>
  )
}

export default OrderList
