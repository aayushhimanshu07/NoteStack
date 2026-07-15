import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in your Supabase credentials.'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage,
    },
  }
)

export const BRANCHES = [] // legacy — filters/upload use src/lib/categories.js
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8]

export const FAKE_EMAIL_DOMAIN = 'notestack.fake'

export function usernameToEmail(username) {
  return `${username.toLowerCase().trim()}@${FAKE_EMAIL_DOMAIN}`
}
