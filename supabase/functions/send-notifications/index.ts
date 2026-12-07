// Supabase Edge Function: send-notifications
// Scans upcoming assignments and payment obligations, generating notification records

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Variables de entorno de Supabase no configuradas')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const now = new Date()
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
    const todayStr = now.toISOString().split('T')[0]
    const in3DaysStr = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    const createdNotifications: any[] = []

    // 1. Escanear asignaciones que inician en las próximas 24 horas
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, title, start_at, created_by, owner_id, status')
      .neq('status', 'completed')
      .neq('status', 'cancelled')
      .gte('start_at', now.toISOString())
      .lte('start_at', in24Hours)

    for (const a of assignments || []) {
      const targetUserId = a.owner_id || a.created_by
      if (!targetUserId) continue

      // Verificar si ya se envió notificación para esta asignación
      const { data: existing } = await supabase
        .from('notifications')
        .select('id')
        .eq('related_assignment_id', a.id)
        .eq('channel', 'in_app')
        .maybeSingle()

      if (!existing) {
        const { data: notif } = await supabase
          .from('notifications')
          .insert({
            user_id: targetUserId,
            related_assignment_id: a.id,
            title: `Recordatorio: ${a.title}`,
            message: `Esta actividad inicia próximamente (${new Date(a.start_at).toLocaleTimeString()}).`,
            channel: 'in_app',
            scheduled_at: now.toISOString(),
            sent_at: now.toISOString(),
          })
          .select()
          .single()

        if (notif) createdNotifications.push(notif)
      }
    }

    // 2. Escanear obligaciones de pago que vencen en los próximos 3 días
    const { data: obligations } = await supabase
      .from('payment_obligations')
      .select('id, name, amount, paid_amount, due_date, user_id, status')
      .neq('status', 'paid')
      .gte('due_date', todayStr)
      .lte('due_date', in3DaysStr)

    for (const o of obligations || []) {
      const { data: existing } = await supabase
        .from('notifications')
        .select('id')
        .eq('related_obligation_id', o.id)
        .eq('channel', 'in_app')
        .maybeSingle()

      if (!existing) {
        const pendingAmount = Number(o.amount) - Number(o.paid_amount || 0)
        const { data: notif } = await supabase
          .from('notifications')
          .insert({
            user_id: o.user_id,
            related_obligation_id: o.id,
            title: `Vencimiento de pago: ${o.name}`,
            message: `Tienes un saldo pendiente de $${pendingAmount.toLocaleString()} que vence el ${o.due_date}.`,
            channel: 'in_app',
            scheduled_at: now.toISOString(),
            sent_at: now.toISOString(),
          })
          .select()
          .single()

        if (notif) createdNotifications.push(notif)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        dispatchedCount: createdNotifications.length,
        notifications: createdNotifications,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
