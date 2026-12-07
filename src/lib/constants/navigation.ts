import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarSync,
  CheckSquare,
  CreditCard,
  FileScan,
  Landmark,
  LayoutDashboard,
  PiggyBank,
  ReceiptText,
  Repeat,
  SlidersHorizontal,
  UserCircle,
  Wallet,
  WalletCards,
} from 'lucide-react'
import type { NavigationSection } from '@/types'
import { ROUTES } from './routes'

export const SIDEBAR_NAVIGATION: NavigationSection[] = [
  {
    id: 'organizacion',
    title: 'Organización',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: ROUTES.DASHBOARD,
        icon: LayoutDashboard,
      },
      {
        id: 'agenda',
        label: 'Mi agenda',
        href: ROUTES.ORGANIZATION.AGENDA,
        icon: Calendar,
      },
      {
        id: 'assignments',
        label: 'Asignaciones',
        href: ROUTES.ORGANIZATION.ASSIGNMENTS,
        icon: CheckSquare,
      },
      {
        id: 'documents-ai',
        label: 'Documentos IA',
        href: ROUTES.ORGANIZATION.DOCUMENTS_AI,
        icon: FileScan,
      },
      {
        id: 'organizations',
        label: 'Organizaciones',
        href: ROUTES.ORGANIZATION.ORGANIZATIONS,
        icon: Building2,
      },
    ],
  },
  {
    id: 'finanzas',
    title: 'Finanzas personales',
    items: [
      {
        id: 'finance-overview',
        label: 'Resumen financiero',
        href: ROUTES.FINANCE.OVERVIEW,
        icon: Wallet,
      },
      {
        id: 'finance-accounts',
        label: 'Cuentas',
        href: ROUTES.FINANCE.ACCOUNTS,
        icon: WalletCards,
      },
      {
        id: 'finance-budget',
        label: 'Presupuesto',
        href: ROUTES.FINANCE.BUDGET,
        icon: BarChart3,
      },
      {
        id: 'finance-transactions',
        label: 'Ingresos y gastos',
        href: ROUTES.FINANCE.TRANSACTIONS,
        icon: ArrowLeftRight,
      },
      {
        id: 'finance-debts',
        label: 'Deudas y créditos',
        href: ROUTES.FINANCE.DEBTS,
        icon: Landmark,
      },
      {
        id: 'finance-cards',
        label: 'Tarjetas de crédito',
        href: ROUTES.FINANCE.CREDIT_CARDS,
        icon: CreditCard,
      },
      {
        id: 'finance-obligations',
        label: 'Obligaciones',
        href: ROUTES.FINANCE.OBLIGATIONS,
        icon: ReceiptText,
      },
      {
        id: 'finance-recurring',
        label: 'Gastos recurrentes',
        href: ROUTES.FINANCE.RECURRING,
        icon: Repeat,
      },
      {
        id: 'finance-savings',
        label: 'Ahorros',
        href: ROUTES.FINANCE.SAVINGS,
        icon: PiggyBank,
      },
      {
        id: 'finance-reports',
        label: 'Informes',
        href: ROUTES.FINANCE.REPORTS,
        icon: BarChart3,
      },
    ],
  },
  {
    id: 'configuracion',
    title: 'Configuración',
    items: [
      {
        id: 'settings-profile',
        label: 'Perfil',
        href: ROUTES.SETTINGS.PROFILE,
        icon: UserCircle,
      },
      {
        id: 'settings-gcal',
        label: 'Google Calendar',
        href: ROUTES.SETTINGS.GOOGLE_CALENDAR,
        icon: CalendarSync,
      },
      {
        id: 'settings-notifications',
        label: 'Notificaciones',
        href: ROUTES.SETTINGS.NOTIFICATIONS,
        icon: Bell,
      },
      {
        id: 'settings-preferences',
        label: 'Preferencias',
        href: ROUTES.SETTINGS.PREFERENCES,
        icon: SlidersHorizontal,
      },
    ],
  },
]
