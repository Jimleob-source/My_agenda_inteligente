import { Compass } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout, AuthLayout } from '@/app/layouts'
import { EmptyState } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from '@/features/auth'
import { ROUTES } from '@/lib/constants'
import { ProtectedRoute, PublicOnlyRoute } from './route-guards'

const DashboardPage = lazy(() =>
  import('@/features/dashboard').then((m) => ({ default: m.DashboardPage })),
)
const QuickCapturePage = lazy(() =>
  import('@/features/quick-capture').then((m) => ({ default: m.QuickCapturePage })),
)
const AgendaPage = lazy(() => import('@/features/agenda').then((m) => ({ default: m.AgendaPage })))
const AssignmentsPage = lazy(() =>
  import('@/features/assignments').then((m) => ({ default: m.AssignmentsPage })),
)
const DocumentsAiPage = lazy(() =>
  import('@/features/documents-ai').then((m) => ({ default: m.DocumentsAiPage })),
)
const OrganizationsPage = lazy(() =>
  import('@/features/organizations').then((m) => ({ default: m.OrganizationsPage })),
)
const FinanceOverviewPage = lazy(() =>
  import('@/features/finance/overview').then((m) => ({ default: m.FinanceOverviewPage })),
)
const FinanceAccountsPage = lazy(() =>
  import('@/features/finance/accounts').then((m) => ({ default: m.FinanceAccountsPage })),
)
const FinanceBudgetPage = lazy(() =>
  import('@/features/finance/budget').then((m) => ({ default: m.FinanceBudgetPage })),
)
const FinanceTransactionsPage = lazy(() =>
  import('@/features/finance/transactions').then((m) => ({ default: m.FinanceTransactionsPage })),
)
const FinanceDebtsPage = lazy(() =>
  import('@/features/finance/debts').then((m) => ({ default: m.FinanceDebtsPage })),
)
const FinanceCreditCardsPage = lazy(() =>
  import('@/features/finance/credit-cards').then((m) => ({ default: m.FinanceCreditCardsPage })),
)
const FinanceObligationsPage = lazy(() =>
  import('@/features/finance/obligations').then((m) => ({ default: m.FinanceObligationsPage })),
)
const FinanceRecurringPage = lazy(() =>
  import('@/features/finance/recurring').then((m) => ({ default: m.FinanceRecurringPage })),
)
const FinanceSavingsPage = lazy(() =>
  import('@/features/finance/savings').then((m) => ({ default: m.FinanceSavingsPage })),
)
const FinanceReportsPage = lazy(() =>
  import('@/features/finance/reports').then((m) => ({ default: m.FinanceReportsPage })),
)
const ProfileSettingsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.ProfileSettingsPage })),
)
const PreferencesSettingsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.PreferencesSettingsPage })),
)
const GoogleCalendarPage = lazy(() =>
  import('@/features/google-calendar').then((m) => ({ default: m.GoogleCalendarPage })),
)
const NotificationsPage = lazy(() =>
  import('@/features/notifications').then((m) => ({ default: m.NotificationsPage })),
)

function PageFallback() {
  return (
    <div className="space-y-4" role="status" aria-label="Cargando módulo">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

function NotFoundPage() {
  return (
    <div className="py-12">
      <EmptyState
        icon={Compass}
        title="Página no encontrada"
        description="La dirección solicitada no existe o fue movida dentro de Agenda Inteligente."
        action={
          <Button asChild size="sm">
            <Link to={ROUTES.DASHBOARD}>Volver al inicio</Link>
          </Button>
        }
      />
    </div>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Rutas públicas de autenticación */}
          <Route element={<PublicOnlyRoute />}>
            <Route element={<AuthLayout />}>
              <Route path={ROUTES.AUTH.LOGIN} element={<LoginPage />} />
              <Route path={ROUTES.AUTH.REGISTER} element={<RegisterPage />} />
              <Route path={ROUTES.AUTH.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
            </Route>
          </Route>

          {/* Recuperación de contraseña desde enlace de correo */}
          <Route element={<AuthLayout />}>
            <Route path={ROUTES.AUTH.RESET_PASSWORD} element={<ResetPasswordPage />} />
          </Route>

          {/* Rutas protegidas de la aplicación */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
              <Route path={ROUTES.QUICK_CAPTURE} element={<QuickCapturePage />} />

              {/* Organización y productividad */}
              <Route path={ROUTES.ORGANIZATION.AGENDA} element={<AgendaPage />} />
              <Route path={ROUTES.ORGANIZATION.ASSIGNMENTS} element={<AssignmentsPage />} />
              <Route path={ROUTES.ORGANIZATION.DOCUMENTS_AI} element={<DocumentsAiPage />} />
              <Route path={ROUTES.ORGANIZATION.ORGANIZATIONS} element={<OrganizationsPage />} />

              {/* Finanzas personales */}
              <Route path={ROUTES.FINANCE.OVERVIEW} element={<FinanceOverviewPage />} />
              <Route path={ROUTES.FINANCE.ACCOUNTS} element={<FinanceAccountsPage />} />
              <Route path={ROUTES.FINANCE.BUDGET} element={<FinanceBudgetPage />} />
              <Route path={ROUTES.FINANCE.TRANSACTIONS} element={<FinanceTransactionsPage />} />
              <Route path={ROUTES.FINANCE.DEBTS} element={<FinanceDebtsPage />} />
              <Route path={ROUTES.FINANCE.CREDIT_CARDS} element={<FinanceCreditCardsPage />} />
              <Route path={ROUTES.FINANCE.OBLIGATIONS} element={<FinanceObligationsPage />} />
              <Route path={ROUTES.FINANCE.RECURRING} element={<FinanceRecurringPage />} />
              <Route path={ROUTES.FINANCE.SAVINGS} element={<FinanceSavingsPage />} />
              <Route path={ROUTES.FINANCE.REPORTS} element={<FinanceReportsPage />} />

              {/* Configuración */}
              <Route path={ROUTES.SETTINGS.PROFILE} element={<ProfileSettingsPage />} />
              <Route path={ROUTES.SETTINGS.GOOGLE_CALENDAR} element={<GoogleCalendarPage />} />
              <Route path="/calendar" element={<GoogleCalendarPage />} />
              <Route path={ROUTES.SETTINGS.NOTIFICATIONS} element={<NotificationsPage />} />
              <Route path={ROUTES.SETTINGS.PREFERENCES} element={<PreferencesSettingsPage />} />

              <Route path="/auth" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
