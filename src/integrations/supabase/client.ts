import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

// ✅ Lê as variáveis do ambiente Vite (.env)
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://zkxfqzepjfsyyuhcouyy.supabase.co"
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
})
