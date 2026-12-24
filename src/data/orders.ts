import { FunctionsHttpError } from '@supabase/supabase-js'
import type { OrderItemRow, OrderRow } from '../lib/database.types.ts'
import { getSupabase } from '../lib/supabase.ts'
import type { Address, CartLine, Order, OrderStatus } from '../types.ts'

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Awaiting payment',
  placed: 'Placed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

/** What an admin can pick. The database refuses to skip the payment or reopen a cancelled order. */
export function getStatusOptions(current: OrderStatus): OrderStatus[] {
  return current === 'pending' ? ['pending', 'cancelled'] : ['placed', 'shipped', 'delivered', 'cancelled']
}

const MAX_ORDERS = 100

function toOrder(row: OrderRow & { order_items: OrderItemRow[] }): Order {
  return {
    id: row.id,
    number: row.number,
    email: row.email,
    status: row.status,
    createdAt: row.created_at,
    address: {
      fullName: row.full_name,
      line1: row.address_line1,
      line2: row.address_line2,
      city: row.city,
      region: row.region,
      postalCode: row.postal_code,
      country: row.country,
    },
    note: row.note,
    discountCode: row.discount_code,
    bagTotal: row.bag_total,
    discountAmount: row.discount_amount,
    shippingAmount: row.shipping_amount,
    total: row.total,
    items: row.order_items.map((item) => ({
      id: item.id,
      productName: item.product_name,
      color: item.color,
      size: item.size,
      unitPrice: item.unit_price,
      quantity: item.quantity,
    })),
  }
}

/**
 * The newest orders: one customer's, or everyone's when `userId` is left out (admins only).
 * Leaves out checkouts that were abandoned before paying.
 */
export async function fetchOrders(userId?: string): Promise<Order[]> {
  let query = getSupabase().from('orders').select('*, order_items(*)').or('paid_at.not.is.null,status.eq.pending')
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query.order('created_at', { ascending: false }).limit(MAX_ORDERS)
  if (error) throw new Error(`Could not load orders: ${error.message}`)
  return data.map(toOrder)
}

export async function fetchOrder(orderId: string): Promise<Order | null> {
  const { data, error } = await getSupabase().from('orders').select('*, order_items(*)').eq('id', orderId).maybeSingle()
  if (error) throw new Error(`Could not load the order: ${error.message}`)
  return data && toOrder(data)
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  // .select().single() turns an update that row-level security blocked into an error.
  const { error } = await getSupabase().from('orders').update({ status }).eq('id', orderId).select('id').single()
  if (error?.code === 'P0001') throw new Error(error.message)
  if (error) throw new Error(`Could not update the order: ${error.message}`)
}

interface NewOrder {
  lines: CartLine[]
  address: Address
  shippingMethod: string
  discountCode: string | null
  note: string
  /** The total shown to the customer. The database works out its own and refuses if they differ. */
  expectedTotal: number
}

// Calls supabase/functions/checkout. Rejects with a message that can be shown to the customer.
async function callCheckout<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase().functions.invoke<T>('checkout', { body })
  if (!error && data) return data
  if (error instanceof FunctionsHttpError) {
    const reply = (await (error.context as Response).json().catch(() => null)) as { error?: string } | null
    if (reply?.error) throw new Error(reply.error)
  }
  console.error(error)
  throw new Error("We couldn't reach the payment service. Please try again.")
}

/** Creates an unpaid order, which holds the stock, and returns the URL of Stripe's page to pay for it. */
export async function startCheckout(order: NewOrder): Promise<string> {
  const { address } = order
  const { url } = await callCheckout<{ url: string }>({
    action: 'start',
    order: {
      items: order.lines.map(({ productId, color, size, quantity }) => ({ product_id: productId, color, size, quantity })),
      address: {
        full_name: address.fullName,
        address_line1: address.line1,
        address_line2: address.line2,
        city: address.city,
        region: address.region,
        postal_code: address.postalCode,
        country: address.country,
      },
      shippingMethod: order.shippingMethod,
      discountCode: order.discountCode,
      note: order.note,
      expectedTotal: order.expectedTotal,
    },
  })
  return url
}

/** Cancels the customer's unpaid order and frees its stock. Returns the order's id if it turns out to be paid. */
export async function releaseCheckout(): Promise<string | null> {
  const { paidOrderId } = await callCheckout<{ paidOrderId: string | null }>({ action: 'release' })
  return paidOrderId
}
