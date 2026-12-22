// The database schema, as supabase-js needs it to type queries.
// Keep in step with supabase/migrations/.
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

export type Database = {
  public: {
    Tables: {
      products: {
        Row: ProductRow
        // Shoppers can only read the catalog.
        Insert: never
        Update: never
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: Record<never, never>
  }
}
