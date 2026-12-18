import { createClient } from '@supabase/supabase-js'
import { env } from './env.js'
const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}
export const db = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, options)
export const authClient = () =>
  createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, options)
