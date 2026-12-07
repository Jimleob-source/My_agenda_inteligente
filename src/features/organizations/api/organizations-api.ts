import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type Organization = Database['public']['Tables']['organizations']['Row']
export type OrganizationInsert = Database['public']['Tables']['organizations']['Insert']
export type OrganizationUpdate = Database['public']['Tables']['organizations']['Update']

export type OrgRole = Database['public']['Enums']['org_role']
export type OrganizationMember = Database['public']['Tables']['organization_members']['Row']

export interface OrganizationWithRole extends Organization {
  my_role?: OrgRole
}

export interface MemberWithProfile extends OrganizationMember {
  profile?: {
    full_name: string | null
    avatar_url: string | null
  }
}

/**
 * Consulta todas las organizaciones a las que pertenece el usuario autenticado.
 */
export async function getUserOrganizations(userId: string): Promise<OrganizationWithRole[]> {
  const supabase = requireSupabaseClient()

  // Consultamos membresías del usuario
  const { data: memberships, error: memError } = await supabase
    .from('organization_members')
    .select('organization_id, role')
    .eq('user_id', userId)

  if (memError) {
    throw new Error(memError.message)
  }

  if (!memberships || memberships.length === 0) {
    return []
  }

  const orgIds = memberships.map((m) => m.organization_id)

  const { data: orgs, error: orgsError } = await supabase
    .from('organizations')
    .select('*')
    .in('id', orgIds)
    .order('name', { ascending: true })

  if (orgsError) {
    throw new Error(orgsError.message)
  }

  const roleMap = new Map(memberships.map((m) => [m.organization_id, m.role]))

  return (orgs || []).map((org) => ({
    ...org,
    my_role: roleMap.get(org.id),
  }))
}

/**
 * Crea una nueva organización y asigna automáticamente al creador como 'owner'.
 */
export async function createOrganization(
  name: string,
  description: string | null,
  userId: string,
): Promise<Organization> {
  const supabase = requireSupabaseClient()

  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .insert({
      name,
      description,
      created_by: userId,
    })
    .select()
    .single()

  if (orgError) {
    throw new Error(orgError.message)
  }

  // Insertar membresía de owner
  const { error: memError } = await supabase.from('organization_members').insert({
    organization_id: org.id,
    user_id: userId,
    role: 'owner',
  })

  if (memError) {
    console.warn('Error al vincular creador como owner:', memError.message)
  }

  return org
}

/**
 * Actualiza los datos de una organización.
 */
export async function updateOrganization(
  orgId: string,
  updates: OrganizationUpdate,
): Promise<Organization> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('organizations')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', orgId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data
}

/**
 * Obtiene los integrantes de una organización.
 */
export async function getOrganizationMembers(orgId: string): Promise<MemberWithProfile[]> {
  const supabase = requireSupabaseClient()

  const { data: members, error: memError } = await supabase
    .from('organization_members')
    .select('*')
    .eq('organization_id', orgId)
    .order('joined_at', { ascending: true })

  if (memError) {
    throw new Error(memError.message)
  }

  if (!members || members.length === 0) {
    return []
  }

  const userIds = members.map((m) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', userIds)

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]))

  return members.map((m) => ({
    ...m,
    profile: profileMap.get(m.user_id),
  }))
}

/**
 * Agrega o invita un usuario a una organización asignándole un rol.
 */
export async function addOrganizationMember(
  orgId: string,
  userId: string,
  role: OrgRole = 'member',
): Promise<OrganizationMember> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('organization_members')
    .insert({
      organization_id: orgId,
      user_id: userId,
      role,
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data
}

/**
 * Actualiza el rol de un miembro.
 */
export async function updateMemberRole(
  memberId: string,
  role: OrgRole,
): Promise<OrganizationMember> {
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('organization_members')
    .update({ role })
    .eq('id', memberId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data
}

/**
 * Elimina a un miembro de la organización.
 */
export async function removeOrganizationMember(memberId: string): Promise<void> {
  const supabase = requireSupabaseClient()

  const { error } = await supabase.from('organization_members').delete().eq('id', memberId)

  if (error) {
    throw new Error(error.message)
  }
}
