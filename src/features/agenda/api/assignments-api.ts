import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type Assignment = Database['public']['Tables']['assignments']['Row']
export type AssignmentInsert = Database['public']['Tables']['assignments']['Insert']
export type AssignmentUpdate = Database['public']['Tables']['assignments']['Update']
export type AssignmentReminder = Database['public']['Tables']['assignment_reminders']['Row']

export interface AssignmentWithReminders extends Assignment {
  reminders?: AssignmentReminder[]
}

export interface GetAssignmentsFilter {
  scope?: Database['public']['Enums']['assignment_scope']
  status?: Database['public']['Enums']['assignment_status']
  startDate?: string
  endDate?: string
}

/**
 * Consulta asignaciones del usuario con filtros opcionales por rango y estado.
 */
export async function getAssignments(
  filter?: GetAssignmentsFilter,
): Promise<AssignmentWithReminders[]> {
  const supabase = requireSupabaseClient()

  let query = supabase
    .from('assignments')
    .select(
      `
      *,
      assignment_reminders (*)
    `,
    )
    .order('start_at', { ascending: true })

  if (filter?.scope) {
    query = query.eq('scope', filter.scope)
  }

  if (filter?.status) {
    query = query.eq('status', filter.status)
  }

  if (filter?.startDate) {
    query = query.gte('start_at', filter.startDate)
  }

  if (filter?.endDate) {
    query = query.lte('start_at', filter.endDate)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(error.message)
  }

  return (data || []).map((item) => ({
    ...item,
    reminders: item.assignment_reminders ?? [],
  }))
}

/**
 * Crea una asignación y opcionalmente sus recordatorios.
 */
export async function createAssignment(
  assignment: AssignmentInsert,
  remindersMinutes: number[] = [],
): Promise<Assignment> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase.from('assignments').insert(assignment).select().single()

  if (error) {
    throw new Error(error.message)
  }

  if (remindersMinutes.length > 0 && assignment.created_by) {
    const remindersPayload = remindersMinutes.map((minutes) => ({
      assignment_id: data.id,
      user_id: assignment.created_by,
      minutes_before: minutes,
      enabled: true,
    }))

    const { error: remError } = await supabase.from('assignment_reminders').insert(remindersPayload)

    if (remError) {
      console.warn('Error al guardar recordatorios:', remError.message)
    }
  }

  return data
}

/**
 * Actualiza una asignación existente.
 */
export async function updateAssignment(id: string, updates: AssignmentUpdate): Promise<Assignment> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('assignments')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data
}

/**
 * Elimina una asignación por ID.
 */
export async function deleteAssignment(id: string): Promise<void> {
  const supabase = requireSupabaseClient()

  const { error } = await supabase.from('assignments').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

/**
 * Elimina múltiples asignaciones por lotes de IDs.
 */
export async function deleteAllAssignments(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0

  const supabase = requireSupabaseClient()
  const batchSize = 100

  for (let i = 0; i < ids.length; i += batchSize) {
    const chunk = ids.slice(i, i + batchSize)
    const { error } = await supabase.from('assignments').delete().in('id', chunk)
    if (error) {
      throw new Error(error.message)
    }
  }

  return ids.length
}
