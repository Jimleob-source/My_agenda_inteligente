import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  disconnectGoogleCalendar,
  exchangeOAuthCode,
  getActiveGoogleConnection,
  getGoogleAuthUrl,
  getUserCalendarSyncs,
  resetAssignmentCalendarSync,
  syncAssignmentToGoogle,
} from '../api/gcal-api'

export const GCAL_CONN_QUERY_KEY = ['google_calendar_connection'] as const
export const GCAL_SYNCS_QUERY_KEY = ['calendar_syncs'] as const

export function useGoogleCalendarConnection(userId?: string | null) {
  return useQuery({
    queryKey: [...GCAL_CONN_QUERY_KEY, userId],
    queryFn: () => (userId ? getActiveGoogleConnection(userId) : Promise.resolve(null)),
    enabled: Boolean(userId),
  })
}

export function useConnectGoogleCalendar() {
  return useMutation({
    mutationFn: () => getGoogleAuthUrl(),
    onSuccess: (authUrl) => {
      window.location.href = authUrl
    },
  })
}

export function useExchangeOAuthCode() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (code: string) => exchangeOAuthCode(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GCAL_CONN_QUERY_KEY })
    },
  })
}

export function useDisconnectGoogleCalendar() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (connectionId: string) => disconnectGoogleCalendar(connectionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GCAL_CONN_QUERY_KEY })
    },
  })
}

export function useSyncAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (assignmentId: string) => syncAssignmentToGoogle(assignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments'] })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: GCAL_SYNCS_QUERY_KEY })
    },
  })
}

export function useResetAndResyncAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (assignmentId: string) => {
      await resetAssignmentCalendarSync(assignmentId)
      return syncAssignmentToGoogle(assignmentId)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: GCAL_SYNCS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['assignments'] })
    },
  })
}

export function useUserCalendarSyncs(userId?: string | null) {
  return useQuery({
    queryKey: [...GCAL_SYNCS_QUERY_KEY, userId],
    queryFn: () => (userId ? getUserCalendarSyncs(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}
