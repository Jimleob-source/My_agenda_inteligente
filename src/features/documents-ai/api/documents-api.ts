import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type DocumentRow = Database['public']['Tables']['documents']['Row']
export type ExtractionJobRow = Database['public']['Tables']['extraction_jobs']['Row']

export interface ExtractedAssignmentItem {
  id: string // Identificador temporal en UI
  title: string
  description?: string
  location?: string
  start_date: string
  start_time: string
  end_time?: string
  participant_name?: string
  notes?: string
  selected: boolean
}

/**
 * Sube un archivo a Supabase Storage y registra su entrada en la tabla `documents`.
 */
export async function uploadAndRegisterDocument(
  file: File,
  userId: string,
  organizationId?: string | null,
): Promise<DocumentRow> {
  const supabase = requireSupabaseClient()

  // 1. Subir archivo al bucket 'documents'
  const fileExt = file.name.split('.').pop()
  const storagePath = `${userId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    throw new Error(`Error al subir archivo a Storage: ${uploadError.message}`)
  }

  // 2. Registrar en la tabla `documents`
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .insert({
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type || 'application/octet-stream',
      storage_path: storagePath,
      uploaded_by: userId,
      organization_id: organizationId || null,
      status: 'uploaded',
    })
    .select()
    .single()

  if (docError) {
    throw new Error(`Error al registrar documento: ${docError.message}`)
  }

  return doc
}

/**
 * Invoca la Edge Function `extract-document` para procesar el archivo mediante Gemini.
 */
export async function invokeExtractDocument(documentId: string): Promise<{
  jobId: string
  assignments: ExtractedAssignmentItem[]
}> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase.functions.invoke('extract-document', {
    body: { documentId },
  })

  if (error) {
    throw new Error(error.message)
  }

  const rawAssignments = data.assignments || []

  // Mapeamos a items editables en UI
  const assignments: ExtractedAssignmentItem[] = rawAssignments.map(
    (a: Record<string, unknown>, idx: number) => ({
      id: `extracted-${idx}-${Date.now()}`,
      title: (a.title as string) || 'Sin título',
      description: (a.description as string) || '',
      location: (a.location as string) || '',
      start_date: (a.start_date as string) || new Date().toISOString().split('T')[0],
      start_time: (a.start_time as string) || '09:00',
      end_time: (a.end_time as string) || '',
      participant_name: (a.participant_name as string) || '',
      notes: (a.notes as string) || '',
      selected: true,
    }),
  )

  return {
    jobId: data.jobId,
    assignments,
  }
}

/**
 * Guarda las asignaciones extraídas y confirmadas por el usuario en la tabla `assignments`.
 */
export async function confirmExtractedAssignments(
  items: ExtractedAssignmentItem[],
  userId: string,
  documentId: string,
  organizationId?: string | null,
): Promise<number> {
  const supabase = requireSupabaseClient()

  const selectedItems = items.filter((item) => item.selected && item.title.trim())
  if (selectedItems.length === 0) return 0

  const payloads = selectedItems.map((item) => {
    const startAt = new Date(`${item.start_date}T${item.start_time}:00`).toISOString()
    const endAt = item.end_time
      ? new Date(`${item.start_date}T${item.end_time}:00`).toISOString()
      : null

    return {
      title: item.title.trim(),
      description: item.description?.trim() || null,
      location: item.location?.trim() || null,
      start_at: startAt,
      end_at: endAt,
      created_by: userId,
      owner_id: userId,
      organization_id: organizationId || null,
      scope: (organizationId
        ? 'organization'
        : 'personal') as Database['public']['Enums']['assignment_scope'],
      status: 'confirmed' as Database['public']['Enums']['assignment_status'],
      source_document_id: documentId,
      ai_extracted: true,
    }
  })

  const { error } = await supabase.from('assignments').insert(payloads)

  if (error) {
    throw new Error(`Error al persistir asignaciones: ${error.message}`)
  }

  return selectedItems.length
}

/**
 * Lista los documentos cargados por el usuario.
 */
export async function getUserDocuments(userId: string): Promise<DocumentRow[]> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('uploaded_by', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return data || []
}

/**
 * Elimina un documento tanto de la base de datos como de Supabase Storage.
 */
export async function deleteDocument(doc: DocumentRow): Promise<void> {
  const supabase = requireSupabaseClient()

  // 1. Eliminar el registro en la base de datos
  // Note: extraction_jobs tiene ON DELETE CASCADE y assignments pone source_document_id en NULL (ON DELETE SET NULL)
  const { error: dbError } = await supabase.from('documents').delete().eq('id', doc.id)

  if (dbError) {
    throw new Error(`Error al eliminar documento: ${dbError.message}`)
  }

  // 2. Eliminar el archivo en Supabase Storage
  if (doc.storage_path) {
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([doc.storage_path])

    if (storageError) {
      console.warn('No se pudo eliminar el archivo de Storage:', storageError.message)
    }
  }
}
