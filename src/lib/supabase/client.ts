import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './types'

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

function isValidHttpUrl(value: string): boolean {
  if (!value) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Guardia de seguridad en cliente:
 * Verifica que nunca se haya configurado accidentalmente una clave `service_role`
 * o `sb_secret_` en una variable pública `VITE_*`.
 */
function assertPublicClientKeyIsSafe(key: string): void {
  if (!key) return

  if (key.startsWith('sb_secret_')) {
    throw new Error(
      '[Seguridad] Se detectó una clave secreta de Supabase en el cliente. Usa únicamente la clave pública (anon / publishable).',
    )
  }

  const parts = key.split('.')
  if (parts.length === 3 && parts[1]) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/')
      const payload = JSON.parse(atob(normalized)) as { role?: string }
      if (payload.role === 'service_role') {
        throw new Error(
          '[Seguridad] Prohibido utilizar la clave `service_role` en el frontend. Configura únicamente `VITE_SUPABASE_ANON_KEY` con la clave pública.',
        )
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('[Seguridad]')) {
        throw error
      }
    }
  }
}

assertPublicClientKeyIsSafe(rawSupabaseAnonKey)

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(rawSupabaseUrl) && rawSupabaseAnonKey.length > 20

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'agenda-inteligente-auth',
      },
    })
  : null

export function requireSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase aún no está configurada. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu archivo .env.local.',
    )
  }
  return supabase
}
