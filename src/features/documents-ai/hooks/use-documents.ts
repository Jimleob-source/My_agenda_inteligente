import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  confirmExtractedAssignments,
  deleteDocument,
  getUserDocuments,
  invokeExtractDocument,
  uploadAndRegisterDocument,
  type DocumentRow,
  type ExtractedAssignmentItem,
} from '../api/documents-api'

export const DOCUMENTS_QUERY_KEY = ['documents'] as const

export function useUserDocuments(userId?: string | null) {
  return useQuery({
    queryKey: [...DOCUMENTS_QUERY_KEY, userId],
    queryFn: () => (userId ? getUserDocuments(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useUploadDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      file,
      userId,
      organizationId,
    }: {
      file: File
      userId: string
      organizationId?: string | null
    }) => uploadAndRegisterDocument(file, userId, organizationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY })
    },
  })
}

export function useExtractDocument() {
  return useMutation({
    mutationFn: (documentId: string) => invokeExtractDocument(documentId),
  })
}

export function useConfirmAssignments() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      items,
      userId,
      documentId,
      organizationId,
    }: {
      items: ExtractedAssignmentItem[]
      userId: string
      documentId: string
      organizationId?: string | null
    }) => confirmExtractedAssignments(items, userId, documentId, organizationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments'] })
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY })
    },
  })
}

export function useDeleteDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (doc: DocumentRow) => deleteDocument(doc),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY })
    },
  })
}
