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

  const clientId = Deno.env.get('GOOGLE_CLIENT_ID')
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET')
  const redirectUri = Deno.env.get('GOOGLE_REDIRECT_URI')

  try {
    const { action, code } = await req.json()

    // 1. Generar URL de autorización para el frontend
    if (action === 'get_auth_url') {
      if (!clientId || !redirectUri) {
        return jsonResponse(
          { error: 'GOOGLE_CLIENT_ID o GOOGLE_REDIRECT_URI no configurados en el servidor.' },
          503,
        )
      }

      const scopes = [
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/calendar.readonly',
        'https://www.googleapis.com/auth/userinfo.email',
      ].join(' ')

      const authUrl =
        `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${encodeURIComponent(clientId)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scopes)}&` +
        `access_type=offline&` +
        `prompt=consent&` +
        `state=${encodeURIComponent(user.id)}`

      return jsonResponse({ authUrl })
    }

    // 2. Intercambio seguro de código por tokens
    if (action === 'exchange_code') {
      if (!code) {
        return jsonResponse({ error: 'Falta el código de autorización.' }, 400)
      }

      if (!clientId || !clientSecret || !redirectUri) {
        return jsonResponse(
          { error: 'Credenciales de Google OAuth incompletas en el servidor.' },
          503,
        )
      }

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      })

      if (!tokenRes.ok) {
        const errBody = await tokenRes.text()
        return jsonResponse(
          { error: `Error en intercambio con Google: ${errBody}` },
          tokenRes.status,
        )
      }

      const tokenData = await tokenRes.json()

      // Obtener el correo de la cuenta de Google
      let googleEmail = null
      try {
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        })
        if (userInfoRes.ok) {
          const userInfo = await userInfoRes.json()
          googleEmail = userInfo.email
        }
      } catch (_e) {
        // No bloqueante
      }

      // Guardar o actualizar conexión en `calendar_connections` preservando refresh_token previo si Google no envía uno nuevo
      const expiresAt = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString()

      let refreshSecretRef: string | null = tokenData.refresh_token || null
      if (!refreshSecretRef) {
        const { data: existingConnection } = await supabaseClient
          .from('calendar_connections')
          .select('refresh_secret_ref')
          .eq('user_id', user.id)
          .eq('provider', 'google')
          .eq('calendar_id', 'primary')
          .maybeSingle()

        refreshSecretRef = existingConnection?.refresh_secret_ref || null
      }

      const { data: connection, error: dbError } = await supabaseClient
        .from('calendar_connections')
        .upsert(
          {
            user_id: user.id,
            provider: 'google',
            calendar_id: 'primary',
            google_email: googleEmail,
            is_active: true,
            token_expires_at: expiresAt,
            // Guardamos referencias a tokens (en producción puede integrarse con Supabase Vault)
            access_secret_ref: tokenData.access_token,
            refresh_secret_ref: refreshSecretRef,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,provider,calendar_id' },
        )
        .select()
        .single()

      if (dbError) {
        return jsonResponse({ error: dbError.message }, 500)
      }

      return jsonResponse({
        success: true,
        connection: {
          id: connection.id,
          google_email: connection.google_email,
          calendar_id: connection.calendar_id,
          is_active: connection.is_active,
        },
      })
    }

    return jsonResponse({ error: 'Acción inválida.' }, 400)
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Error interno.' },
      500,
    )
  }
})
