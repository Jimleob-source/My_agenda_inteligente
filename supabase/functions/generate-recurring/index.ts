// Supabase Edge Function: generate-recurring
// Generates payment_obligations idempotently from active recurring_obligations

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
      throw new Error('Variables de entorno de Supabase no configuradas en Edge Function')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const todayStr = new Date().toISOString().split('T')[0]

    // 1. Obtener todas las obligaciones recurrentes activas cuya próxima fecha ya venció o es hoy
    const { data: recurringList, error: recError } = await supabase
      .from('recurring_obligations')
      .select('*')
      .eq('active', true)
      .eq('auto_generate', true)
      .lte('next_due_date', todayStr)

    if (recError) throw recError

    const generatedObligations: any[] = []

    for (const rec of recurringList || []) {
      const occurrenceKey = `${rec.id}-${rec.next_due_date}`

      // Verificar si ya existe una obligación para esta ocurrencia (Idempotencia)
      const { data: existing } = await supabase
        .from('payment_obligations')
        .select('id')
        .eq('occurrence_key', occurrenceKey)
        .maybeSingle()

      if (!existing) {
        // Crear la obligación pendiente
        const { data: created, error: insertError } = await supabase
          .from('payment_obligations')
          .insert({
            user_id: rec.user_id,
            recurring_obligation_id: rec.id,
            name: rec.name,
            amount: rec.amount,
            paid_amount: 0,
            due_date: rec.next_due_date,
            status: 'pending',
            occurrence_key: occurrenceKey,
            notes: rec.description,
          })
          .select()
          .single()

        if (!insertError && created) {
          generatedObligations.push(created)
        }
      }

      // Calcular la siguiente fecha de vencimiento según la frecuencia
      const nextDate = new Date(rec.next_due_date)
      switch (rec.frequency) {
        case 'weekly':
          nextDate.setDate(nextDate.getDate() + 7)
          break
        case 'biweekly':
          nextDate.setDate(nextDate.getDate() + 14)
          break
        case 'monthly':
          nextDate.setMonth(nextDate.getMonth() + 1)
          break
        case 'yearly':
          nextDate.setFullYear(nextDate.getFullYear() + 1)
          break
        default:
          nextDate.setMonth(nextDate.getMonth() + 1)
          break
      }

      const nextDueStr = nextDate.toISOString().split('T')[0]

      // Actualizar la regla recurrente con su próxima fecha
      await supabase
        .from('recurring_obligations')
        .update({
          next_due_date: nextDueStr,
          updated_at: new Date().toISOString(),
        })
        .eq('id', rec.id)
    }

    return new Response(
      JSON.stringify({
        success: true,
        generatedCount: generatedObligations.length,
        obligations: generatedObligations,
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
