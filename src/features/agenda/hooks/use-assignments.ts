import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createAssignment,
  deleteAllAssignments,
  deleteAssignment,
  getAssignments,
  updateAssignment,
  type AssignmentInsert,
  type AssignmentUpdate,
  type GetAssignmentsFilter,
} from '../api/assignments-api'

export const ASSIGNMENTS_QUERY_KEY = ['assignments'] as const

export function useAssignments(filter?: GetAssignmentsFilter) {
  return useQuery({
    queryKey: [...ASSIGNMENTS_QUERY_KEY, filter],
    queryFn: () => getAssignments(filter),
  })
}

export function useCreateAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      assignment,
      remindersMinutes,
    }: {
      assignment: AssignmentInsert
      remindersMinutes?: number[]
    }) => createAssignment(assignment, remindersMinutes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
  })
}

export function useUpdateAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: AssignmentUpdate }) =>
      updateAssignment(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
  })
}

export function useDeleteAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
  })
}

export function useDeleteAllAssignments() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (ids: string[]) => deleteAllAssignments(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
  })
}
