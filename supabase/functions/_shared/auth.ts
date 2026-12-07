import { createClient } from 'jsr:@supabase/supabase-js@2'

export async function requireAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return { user: null, supabaseClient: null, error: 'Falta encabezado Authorization.' }
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''

  const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  })

  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser()

  if (error || !user) {
    return { user: null, supabaseClient: null, error: 'Sesión inválida o expirada.' }
  }

  return { user, supabaseClient, error: null }
}
