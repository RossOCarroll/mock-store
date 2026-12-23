import type { OrderItemRow, OrderRow } from '../lib/database.types.ts'
import { getSupabase } from '../lib/supabase.ts'
import type { Address, CartLine, Order, OrderStatus } from '../types.ts'

export const ORDER_STATUSES: OrderStatus[] = ['placed', 'shipped', 'delivered', 'cancelled']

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

/** The newest orders: one customer's, or everyone's when `userId` is left out (admins only). */
export async function fetchOrders(userId?: string): Promise<Order[]> {
  let query = getSupabase().from('orders').select('*, order_items(*)')
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query.order('created_at', { ascending: false }).limit(MAX_ORDERS)
  if (error) throw new Error(`Could not load orders: ${error.message}`)
  return data.map(toOrder)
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

/** Returns the new order's id. */
export async function placeOrder(order: NewOrder): Promise<string> {
  const { address } = order
  const { data, error } = await getSupabase().rpc('place_order', {
    p_items: order.lines.map(({ productId, color, size, quantity }) => ({ product_id: productId, color, size, quantity })),
    p_address: {
      full_name: address.fullName,
      address_line1: address.line1,
      address_line2: address.line2,
      city: address.city,
      region: address.region,
      postal_code: address.postalCode,
      country: address.country,
    },
    p_shipping_method: order.shippingMethod,
    p_discount_code: order.discountCode,
    p_note: order.note,
    p_expected_total: order.expectedTotal,
  })
  if (error) {
    // P0001 is a message place_order() raised for the customer to read.
    if (error.code === 'P0001') throw new Error(error.message)
    console.error(error)
    throw new Error("We couldn't place your order. Please try again.")
  }
  return data
}
