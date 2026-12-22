import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types.ts'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(url && key)

let client: SupabaseClient<Database> | undefined

// Created on first use, so missing settings surface as a failed request the UI can show, not a blank page.
export function getSupabase(): SupabaseClient<Database> {
  if (!client) {
    if (!url || !key) {
      throw new Error('Missing Supabase settings: copy .env.example to .env.local, fill it in and restart the dev server.')
    }
    client = createClient<Database>(url, key)
  }
  return client
}
