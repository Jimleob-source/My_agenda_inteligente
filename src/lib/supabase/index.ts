export { isSupabaseConfigured, requireSupabaseClient, supabase } from './client'
export {
  getVerifiedUser,
  normalizeSupabaseError,
  signOutCurrentUser,
  type NormalizedError,
} from './helpers'
export type { Database, Json } from './types'
