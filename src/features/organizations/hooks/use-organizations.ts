import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addOrganizationMember,
  createOrganization,
  getOrganizationMembers,
  getUserOrganizations,
  removeOrganizationMember,
  updateMemberRole,
  updateOrganization,
  type OrgRole,
  type OrganizationUpdate,
} from '../api/organizations-api'

export const ORGS_QUERY_KEY = ['organizations'] as const
export const MEMBERS_QUERY_KEY = ['organization_members'] as const

export function useUserOrganizations(userId?: string | null) {
  return useQuery({
    queryKey: [...ORGS_QUERY_KEY, userId],
    queryFn: () => (userId ? getUserOrganizations(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      name,
      description,
      userId,
    }: {
      name: string
      description: string | null
      userId: string
    }) => createOrganization(name, description, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORGS_QUERY_KEY })
    },
  })
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ orgId, updates }: { orgId: string; updates: OrganizationUpdate }) =>
      updateOrganization(orgId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORGS_QUERY_KEY })
    },
  })
}

export function useOrganizationMembers(orgId?: string | null) {
  return useQuery({
    queryKey: [...MEMBERS_QUERY_KEY, orgId],
    queryFn: () => (orgId ? getOrganizationMembers(orgId) : Promise.resolve([])),
    enabled: Boolean(orgId),
  })
}

export function useAddOrganizationMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ orgId, userId, role }: { orgId: string; userId: string; role?: OrgRole }) =>
      addOrganizationMember(orgId, userId, role),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...MEMBERS_QUERY_KEY, variables.orgId] })
    },
  })
}

export function useUpdateMemberRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      memberId,
      role,
      orgId: _orgId,
    }: {
      memberId: string
      role: OrgRole
      orgId: string
    }) => updateMemberRole(memberId, role),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...MEMBERS_QUERY_KEY, variables.orgId] })
    },
  })
}

export function useRemoveOrganizationMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ memberId, orgId: _orgId }: { memberId: string; orgId: string }) =>
      removeOrganizationMember(memberId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...MEMBERS_QUERY_KEY, variables.orgId] })
    },
  })
}
