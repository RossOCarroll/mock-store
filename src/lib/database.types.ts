// The database schema, as supabase-js needs it to type queries.
// Keep in step with supabase/migrations/.
import type { OrderStatus } from '../types.ts'

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// These are `type`s, not `interface`s: supabase-js needs the implicit index signature.
export type ProductRow = {
  id: string
  name: string
  price: number
  compare_at_price: number | null
  category: string
  description: string
  emoji: string
  image: string | null
  colors: Json
  rating: number
  is_new: boolean
  in_stock: boolean
  created_at: string
}

export type ProductInsert = Omit<ProductRow, 'id' | 'created_at'>

type VariantRow = { product_id: string; color: string; size: string; position: number; stock: number }

export type ProductWithVariantsRow = ProductRow & { product_variants: VariantRow[] }

type CartRow = { user_id: string; discount_code: string | null; note: string; updated_at: string }

type CartItemRow = { user_id: string; product_id: string; color: string; size: string; quantity: number; position: number }

export type OrderRow = {
  id: string
  number: number
  user_id: string | null
  email: string
  status: OrderStatus
  full_name: string
  address_line1: string
  address_line2: string
  city: string
  region: string
  postal_code: string
  country: string
  note: string
  discount_code: string | null
  bag_total: number
  discount_amount: number
  shipping_method: string
  shipping_amount: number
  total: number
  created_at: string
}

export type OrderItemRow = {
  id: number
  order_id: string
  product_id: string | null
  product_name: string
  color: string
  size: string
  unit_price: number
  quantity: number
}

export type Database = {
  public: {
    Tables: {
      // Written through save_product().
      products: { Row: ProductRow; Insert: never; Update: never; Relationships: [] }
      product_variants: {
        Row: VariantRow
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'product_variants_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
      admins: { Row: { user_id: string }; Insert: never; Update: never; Relationships: [] }
      // Written through save_cart().
      carts: { Row: CartRow; Insert: never; Update: never; Relationships: [] }
      cart_items: {
        Row: CartItemRow
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'cart_items_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'carts'
            referencedColumns: ['user_id']
          },
        ]
      }
      // Created through place_order(); only the status can be changed, by admins.
      orders: { Row: OrderRow; Insert: never; Update: { status: OrderStatus }; Relationships: [] }
      order_items: {
        Row: OrderItemRow
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey'
            columns: ['order_id']
            isOneToOne: false
            referencedRelation: 'orders'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: Record<never, never>
    Functions: {
      save_product: { Args: { p_id: string | null; p_product: ProductInsert; p_variants: Json }; Returns: string }
      save_cart: { Args: { p_items: Json; p_discount_code: string | null; p_note: string }; Returns: undefined }
      place_order: {
        Args: {
          p_items: Json
          p_address: Json
          p_shipping_method: string
          p_discount_code: string | null
          p_note: string
          p_expected_total: number
        }
        Returns: string
      }
    }
  }
}
