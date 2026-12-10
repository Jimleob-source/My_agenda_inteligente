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

function extractGoogleErrorDetail(rawError: string): string {
  const jsonStart = rawError.indexOf('{')
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawError.slice(jsonStart)) as {
        error?: { code?: number; message?: string }
      }
      if (parsed?.error?.message) {
        return parsed.error.code
          ? `Google (${parsed.error.code}): ${parsed.error.message}`
          : parsed.error.message
      }
    } catch {
      // Ignorar si no es JSON válido
    }
  }
  return rawError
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
      ? await (error as { context: { json: () => Promise<{ error?: string }> } }).context
          .json()
          .then((j) => j.error)
          .catch(() => error.message)
      : error.message

    if (!message || message === 'Error en la sincronización con Google Calendar.') {
      const { data: syncRow } = await supabase
        .from('calendar_syncs')
        .select('error_message')
        .eq('assignment_id', assignmentId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (syncRow?.error_message) {
        throw new Error(extractGoogleErrorDetail(syncRow.error_message))
      }
    }

    throw new Error(message || error.message)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  return data.externalEventId
}

/**
 * Elimina o limpia la referencia previa en `calendar_syncs` para forzar la creación de un evento nuevo en Google Calendar.
 */
export async function resetAssignmentCalendarSync(assignmentId: string): Promise<void> {
  const supabase = requireSupabaseClient()

  const { error: deleteError } = await supabase
    .from('calendar_syncs')
    .delete()
    .eq('assignment_id', assignmentId)

  if (deleteError) {
    const { error: updateError } = await supabase
      .from('calendar_syncs')
      .update({
        external_event_id: null,
        status: 'pending',
        error_message: null,
        updated_at: new Date().toISOString(),
      })
      .eq('assignment_id', assignmentId)

    if (updateError) {
      throw new Error(updateError.message)
    }
  }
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
