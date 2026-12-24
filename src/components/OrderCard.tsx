import type { ReactNode } from 'react'
import { STATUS_LABELS } from '../data/orders.ts'
import type { Order } from '../types.ts'
import { formatPrice } from '../utils/formatPrice.ts'
import { formatOptions } from '../utils/variants.ts'
import './OrderCard.css'

interface OrderCardProps {
  order: Order
  /** Replaces the status text, e.g. with a control to change it. */
  statusControl?: ReactNode
  showCustomer?: boolean
}

function OrderCard({ order, statusControl, showCustomer = false }: OrderCardProps) {
  const { address } = order

  return (
    <article className="order-card" data-testid={`order-${order.number}`}>
      <header className="order-card__header">
        <div>
          <h3 className="order-card__title">Order #{order.number}</h3>
          <p className="order-card__meta">
            {new Date(order.createdAt).toLocaleDateString('en-US', { dateStyle: 'long' })}
            {showCustomer && ` · ${order.email}`}
          </p>
        </div>
        {statusControl ?? <span className="order-card__status">{STATUS_LABELS[order.status]}</span>}
      </header>

      <ul className="order-card__items">
        {order.items.map((item) => (
          <li key={item.id}>
            <span>
              {item.quantity} × {item.productName} <span className="order-card__meta">({formatOptions(item.color, item.size)})</span>
            </span>
            <span>{formatPrice(item.unitPrice * item.quantity)}</span>
          </li>
        ))}
        {order.discountAmount > 0 && (
          <li>
            <span>Discount ({order.discountCode})</span>
            <span>−{formatPrice(order.discountAmount)}</span>
          </li>
        )}
        <li>
          <span>Shipping</span>
          <span>{order.shippingAmount === 0 ? 'Free' : formatPrice(order.shippingAmount)}</span>
        </li>
        <li className="order-card__total">
          <span>Total</span>
          <span>{formatPrice(order.total)}</span>
        </li>
      </ul>

      <p className="order-card__meta">
        Ships to{' '}
        {[address.fullName, address.line1, address.line2, address.city, address.region, address.postalCode, address.country]
          .filter(Boolean)
          .join(', ')}
      </p>
      {order.note && <p className="order-card__meta">Note: {order.note}</p>}
    </article>
  )
}

export default OrderCard
