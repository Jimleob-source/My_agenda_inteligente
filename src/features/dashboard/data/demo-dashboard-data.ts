import type { DemoAssignmentItem, DemoCashflowPoint, DemoObligationItem } from '@/types'

/**
 * DATOS EXCLUSIVOS DE DEMOSTRACIÓN VISUAL.
 * Se muestran únicamente cuando el usuario activa la vista previa mientras se vincula
 * el proyecto `agenda` en Supabase. Nunca deben mezclarse con datos persistidos reales.
 */
export const DEMO_DASHBOARD_METRICS = {
  monthlyIncome: 6_850_000,
  monthlyExpenses: 4_120_000,
  monthlyBudgetLimit: 5_000_000,
  availableBudget: 880_000,
  totalPendingDebt: 18_450_000,
  pendingObligationsCount: 3,
} as const

export const DEMO_UPCOMING_ASSIGNMENTS: DemoAssignmentItem[] = [
  {
    id: 'demo-asg-1',
    title: 'Revisión trimestral de presupuesto operativo',
    startsAt: 'Hoy · 09:30',
    endsAt: '10:30',
    location: 'Sala Norte · Piso 4',
    organizationName: 'Consejo Directivo',
    category: 'Reunión',
    status: 'in_progress',
  },
  {
    id: 'demo-asg-2',
    title: 'Entrega de informe técnico y validación de cronograma',
    startsAt: 'Hoy · 14:00',
    endsAt: '15:30',
    location: 'Remoto · Google Meet',
    organizationName: 'Equipo Proyecto Atlas',
    category: 'Entregable',
    status: 'pending',
  },
  {
    id: 'demo-asg-3',
    title: 'Consulta médica de control anual',
    startsAt: 'Mañana · 08:00',
    endsAt: '08:45',
    location: 'Centro Médico Metropolitano',
    category: 'Personal',
    status: 'pending',
  },
]

export const DEMO_UPCOMING_OBLIGATIONS: DemoObligationItem[] = [
  {
    id: 'demo-obl-1',
    name: 'Canon de arrendamiento',
    category: 'Vivienda',
    dueDate: '10 nov',
    amount: 1_850_000,
    pendingBalance: 1_850_000,
    status: 'due_soon',
  },
  {
    id: 'demo-obl-2',
    name: 'Tarjeta Crédito Visa ···· 4821',
    category: 'Tarjetas',
    dueDate: '15 nov',
    amount: 940_000,
    pendingBalance: 940_000,
    status: 'pending',
  },
  {
    id: 'demo-obl-3',
    name: 'Servicio de fibra óptica e internet',
    category: 'Servicios públicos',
    dueDate: '18 nov',
    amount: 135_000,
    pendingBalance: 135_000,
    status: 'pending',
  },
]

export const DEMO_CASHFLOW_SERIES: DemoCashflowPoint[] = [
  { month: 'Jun', ingresos: 6_400_000, egresos: 4_350_000 },
  { month: 'Jul', ingresos: 6_400_000, egresos: 4_680_000 },
  { month: 'Ago', ingresos: 6_950_000, egresos: 4_210_000 },
  { month: 'Sep', ingresos: 6_500_000, egresos: 3_980_000 },
  { month: 'Oct', ingresos: 6_850_000, egresos: 4_490_000 },
  { month: 'Nov', ingresos: 6_850_000, egresos: 4_120_000 },
]
