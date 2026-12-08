import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** True only when both public env vars are present. The app never fakes auth. */
export const supabaseConfigured = Boolean(url && anon)
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, anon!) : null
