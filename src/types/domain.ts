import type { LucideIcon } from 'lucide-react'

export type OrganizationRole = 'owner' | 'admin' | 'editor' | 'member' | 'viewer'

export type AssignmentStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

export type ObligationStatus = 'pending' | 'due_soon' | 'overdue' | 'partial' | 'paid'

export type RecurrenceFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly'

export interface NavigationItem {
  id: string
  label: string
  href: string
  icon: LucideIcon
  badge?: string
}

export interface NavigationSection {
  id: string
  title: string
  items: NavigationItem[]
}

export interface DemoAssignmentItem {
  id: string
  title: string
  startsAt: string
  endsAt: string
  location: string
  organizationName?: string
  category: string
  status: AssignmentStatus
}

export interface DemoObligationItem {
  id: string
  name: string
  category: string
  dueDate: string
  amount: number
  pendingBalance: number
  status: ObligationStatus
}

export interface DemoCashflowPoint {
  month: string
  ingresos: number
  egresos: number
}
