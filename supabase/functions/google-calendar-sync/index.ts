import { requireAuthenticatedUser } from '../_shared/auth.ts'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

async function refreshGoogleAccessToken(refreshToken: string): Promise<{
  accessToken: string
  expiresAt: string
}> {
  const clientId = Deno.env.get('GOOGLE_CLIENT_ID')
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET')

  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET no configurados en el servidor.')
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  })

  if (!tokenRes.ok) {
    throw new Error(
      'Tu sesión de Google Calendar expiró. Ve a Google Calendar, desconecta y vuelve a conectar tu cuenta.',
    )
  }

  const tokenData = await tokenRes.json()
  if (!tokenData.access_token) {
    throw new Error('Google no devolvió un nuevo token de acceso.')
  }

  const expiresAt = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString()
  return { accessToken: tokenData.access_token as string, expiresAt }
}

async function syncEventWithGoogle(
  accessToken: string,
  calendarId: string,
  eventPayload: Record<string, unknown>,
  externalEventId?: string | null,
): Promise<{ res: Response; usedEventId: string | null }> {
  if (externalEventId) {
    const updateUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(externalEventId)}`
    const putRes = await fetch(updateUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventPayload),
    })

    // Si el evento fue eliminado o no es accesible en Google Calendar, volver a crearlo con POST
    if (putRes.status !== 404 && putRes.status !== 410 && putRes.status !== 403) {
      return { res: putRes, usedEventId: externalEventId }
    }
  }

  const createUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`
  const postRes = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventPayload),
  })
  return { res: postRes, usedEventId: null }
}

async function saveSyncRecord(
  supabaseClient: NonNullable<Awaited<ReturnType<typeof requireAuthenticatedUser>>['supabaseClient']>,
  existingSyncId: string | undefined,
  payload: Record<string, unknown>,
) {
  if (existingSyncId) {
    await supabaseClient.from('calendar_syncs').update(payload).eq('id', existingSyncId)
    return
  }
  await supabaseClient.from('calendar_syncs').insert(payload)
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const { user, supabaseClient, error: authError } = await requireAuthenticatedUser(req)
  if (authError || !user || !supabaseClient) {
    return jsonResponse({ error: authError ?? 'No autorizado' }, 401)
  }

  try {
    const { assignmentId } = await req.json()
    if (!assignmentId) {
      return jsonResponse({ error: 'assignmentId es requerido.' }, 400)
    }

    // 1. Obtener conexión activa de Google
    const { data: connection, error: connError } = await supabaseClient
      .from('calendar_connections')
      .select('*')
      .eq('user_id', user.id)
      .eq('provider', 'google')
      .eq('is_active', true)
      .maybeSingle()

    if (connError || !connection || !connection.access_secret_ref) {
      return jsonResponse(
        { error: 'No tienes una cuenta de Google Calendar vinculada y activa.' },
        400,
      )
    }

    // 2. Obtener la asignación
    const { data: assignment, error: asgError } = await supabaseClient
      .from('assignments')
      .select('*')
      .eq('id', assignmentId)
      .single()

    if (asgError || !assignment) {
      return jsonResponse({ error: 'Asignación no encontrada.' }, 404)
    }

    // Consultar registro previo de sincronización
    const { data: existingSync } = await supabaseClient
      .from('calendar_syncs')
      .select('*')
      .eq('assignment_id', assignmentId)
      .eq('user_id', user.id)
      .maybeSingle()

    // 3. Refrescar token si está expirado o próximo a expirar (margen de 5 min)
    let accessToken = connection.access_secret_ref
    let refreshedAlready = false
    const isExpired =
      connection.token_expires_at !== null &&
      Date.now() >= new Date(connection.token_expires_at).getTime() - 5 * 60 * 1000

    if (isExpired) {
      if (!connection.refresh_secret_ref) {
        return jsonResponse(
          {
            error:
              'Tu sesión de Google Calendar expiró. Ve a Google Calendar, desconecta y vuelve a conectar tu cuenta.',
          },
          401,
        )
      }

      const refreshed = await refreshGoogleAccessToken(connection.refresh_secret_ref)
      accessToken = refreshed.accessToken
      refreshedAlready = true

      await supabaseClient
        .from('calendar_connections')
        .update({
          access_secret_ref: accessToken,
          token_expires_at: refreshed.expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', connection.id)
    }

    // 4. Preparar payload del evento en Google Calendar con recordatorios personalizados:
    // 1 semana antes (10080 min), 3 días antes (4320 min), 1 día antes (1440 min), 2 horas antes (120 min), 30 minutos antes (30 min)
    const startDate = new Date(assignment.start_at)
    const parsedEnd = assignment.end_at ? new Date(assignment.end_at) : null
    const endDate =
      parsedEnd && !Number.isNaN(parsedEnd.getTime()) && parsedEnd.getTime() > startDate.getTime()
        ? parsedEnd
        : new Date(startDate.getTime() + 60 * 60 * 1000)

    const startTimeIso = startDate.toISOString()
    const endTimeIso = endDate.toISOString()

    // Google Calendar API permite hasta 5 reminders en overrides
    const eventPayload = {
      summary: assignment.title,
      description: assignment.description || '',
      location: assignment.location || '',
      status: 'confirmed',
      start: { dateTime: startTimeIso },
      end: { dateTime: endTimeIso },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10080 }, // 1 semana antes (7 días)
          { method: 'popup', minutes: 4320 },  // 3 días antes
          { method: 'popup', minutes: 1440 },  // 1 día antes
          { method: 'popup', minutes: 120 },   // 2 horas antes
          { method: 'popup', minutes: 30 },    // 30 minutos antes
        ],
      },
    }

    const calendarId = connection.calendar_id || 'primary'
    let externalEventId = existingSync?.external_event_id ?? null

    let { res: googleRes } = await syncEventWithGoogle(
      accessToken,
      calendarId,
      eventPayload,
      externalEventId,
    )

    // Reintentar una vez si Google devuelve 401 y aún tenemos refresh_token
    if (googleRes.status === 401 && !refreshedAlready && connection.refresh_secret_ref) {
      const refreshed = await refreshGoogleAccessToken(connection.refresh_secret_ref)
      accessToken = refreshed.accessToken

      await supabaseClient
        .from('calendar_connections')
        .update({
          access_secret_ref: accessToken,
          token_expires_at: refreshed.expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', connection.id)

      const retry = await syncEventWithGoogle(
        accessToken,
        calendarId,
        eventPayload,
        externalEventId,
      )
      googleRes = retry.res
    }

    if (!googleRes.ok) {
      const errText = await googleRes.text()
      let detail = errText
      try {
        const parsed = JSON.parse(errText) as { error?: { message?: string } }
        if (parsed?.error?.message) {
          detail = parsed.error.message
        }
      } catch {
        // Mantener texto plano si no es JSON
      }

      // Registrar falla en `calendar_syncs`
      await saveSyncRecord(supabaseClient, existingSync?.id, {
        assignment_id: assignmentId,
        user_id: user.id,
        connection_id: connection.id,
        status: 'failed',
        error_message: `Google API Error (${googleRes.status}): ${detail}`,
        updated_at: new Date().toISOString(),
      })

      if (googleRes.status === 401) {
        return jsonResponse(
          {
            error:
              'Tu sesión de Google Calendar expiró. Ve a Google Calendar, desconecta y vuelve a conectar tu cuenta.',
          },
          401,
        )
      }

      return jsonResponse(
        { error: `Error en Google Calendar (${googleRes.status}): ${detail}` },
        502,
      )
    }

    const eventData = await googleRes.json()
    externalEventId = eventData.id

    // 5. Actualizar estado exitoso en `calendar_syncs`
    await saveSyncRecord(supabaseClient, existingSync?.id, {
      assignment_id: assignmentId,
      user_id: user.id,
      connection_id: connection.id,
      external_event_id: externalEventId,
      status: 'synced',
      error_message: null,
      last_synced_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    return jsonResponse({
      success: true,
      externalEventId,
      status: 'synced',
    })
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Error interno de sincronización.' },
      500,
    )
  }
})
