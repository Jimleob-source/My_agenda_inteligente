import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type CalendarConnectionRow = Database['public']['Tables']['calendar_connections']['Row']
export type CalendarSyncRow = Database['public']['Tables']['calendar_syncs']['Row']

/**
 * Obtiene la conexión activa de Google Calendar del usuario.
 */
export async function getActiveGoogleConnection(
  userId: string,
): Promise<CalendarConnectionRow | null> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('calendar_connections')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'google')
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  return data
}

/**
 * Solicita a la Edge Function la URL segura de OAuth 2.0 de Google.
 */
export async function getGoogleAuthUrl(): Promise<string> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase.functions.invoke('google-calendar-oauth', {
    body: { action: 'get_auth_url' },
  })

  if (error) {
    // Si la función retorna un error JSON con status no 2xx, supabase-js incluye contexto
    const message = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context
      ? await (error as { context: { json: () => Promise<{ error?: string }> } }).context.json().then(j => j.error).catch(() => error.message)
      : error.message
    throw new Error(message || error.message)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  if (!data?.authUrl) {
    throw new Error('La Edge Function no retornó una URL de autenticación.')
  }

  return data.authUrl
}

/**
 * Envía el código de autorización obtenido del callback de Google a la Edge Function.
 */
export async function exchangeOAuthCode(code: string): Promise<void> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase.functions.invoke('google-calendar-oauth', {
    body: { action: 'exchange_code', code },
  })

  if (error) {
    const message = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context
      ? await (error as { context: { json: () => Promise<{ error?: string }> } }).context.json().then(j => j.error).catch(() => error.message)
      : error.message
    throw new Error(message || error.message)
  }

  if (data?.error) {
    throw new Error(data.error)
  }
}

/**
 * Desconecta la cuenta de Google Calendar.
 */
export async function disconnectGoogleCalendar(connectionId: string): Promise<void> {
  const supabase = requireSupabaseClient()

  const { error } = await supabase
    .from('calendar_connections')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', connectionId)

  if (error) {
    throw new Error(error.message)
  }
}

/**
 * Dispara la sincronización de una asignación con Google Calendar.
 */
export async function syncAssignmentToGoogle(assignmentId: string): Promise<string> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase.functions.invoke('google-calendar-sync', {
    body: { assignmentId },
  })

  if (error) {
    const message = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context
      ? await (error as { context: { json: () => Promise<{ error?: string }> } }).context.json().then(j => j.error).catch(() => error.message)
      : error.message
    throw new Error(message || error.message)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  return data.externalEventId
}

/**
 * Obtiene el historial de sincronizaciones del usuario.
 */
export async function getUserCalendarSyncs(userId: string): Promise<CalendarSyncRow[]> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('calendar_syncs')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return data || []
}
