import { requireAuthenticatedUser } from '../_shared/auth.ts'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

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

    // 3. Preparar payload del evento en Google Calendar con recordatorios personalizados:
    // 1 semana antes (10080 min), 3 días antes (4320 min), 1 día antes (1440 min), 2 horas antes (120 min), 30 minutos antes (30 min)
    const startTimeIso = new Date(assignment.start_at).toISOString()
    const endTimeIso = assignment.end_at
      ? new Date(assignment.end_at).toISOString()
      : new Date(new Date(assignment.start_at).getTime() + 60 * 60 * 1000).toISOString()

    // Google Calendar API permite hasta 5 reminders en overrides
    const eventPayload = {
      summary: assignment.title,
      description: assignment.description || '',
      location: assignment.location || '',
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
    let googleRes: Response
    let externalEventId = existingSync?.external_event_id

    if (externalEventId) {
      // Actualizar evento existente (idempotente)
      const updateUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${externalEventId}`
      googleRes = await fetch(updateUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${connection.access_secret_ref}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventPayload),
      })
    } else {
      // Crear nuevo evento
      const createUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`
      googleRes = await fetch(createUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${connection.access_secret_ref}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventPayload),
      })
    }

    if (!googleRes.ok) {
      const errText = await googleRes.text()

      // Registrar falla en `calendar_syncs`
      await supabaseClient.from('calendar_syncs').upsert(
        {
          assignment_id: assignmentId,
          user_id: user.id,
          connection_id: connection.id,
          status: 'failed',
          error_message: `Google API Error: ${errText}`,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'assignment_id,user_id,connection_id' },
      )

      return jsonResponse({ error: 'Error en la sincronización con Google Calendar.' }, 502)
    }

    const eventData = await googleRes.json()
    externalEventId = eventData.id

    // 4. Actualizar estado exitoso en `calendar_syncs`
    await supabaseClient.from('calendar_syncs').upsert(
      {
        assignment_id: assignmentId,
        user_id: user.id,
        connection_id: connection.id,
        external_event_id: externalEventId,
        status: 'synced',
        error_message: null,
        last_synced_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'assignment_id,user_id,connection_id' },
    )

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
