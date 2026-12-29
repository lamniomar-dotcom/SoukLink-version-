import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/** False until .env is filled in: the app then shows setup instructions. */
export const isSupabaseConfigured = Boolean(url && key)

// The key must be the publishable (anon) key. Never put a secret/service_role key in a VITE_ variable.
export const supabase = createClient(url || 'https://not-configured.invalid', key || 'not-configured')
