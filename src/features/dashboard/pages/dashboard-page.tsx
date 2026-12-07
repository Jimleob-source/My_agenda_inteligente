import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  Clock,
  FileScan,
  MapPin,
  Plus,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '@/app/providers'
import { DemoDataBanner, EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ROUTES } from '@/lib/constants'
import { formatCurrency, formatPercent } from '@/lib/utils'
import type { ObligationStatus } from '@/types'
import {
  DEMO_CASHFLOW_SERIES,
  DEMO_DASHBOARD_METRICS,
  DEMO_UPCOMING_ASSIGNMENTS,
  DEMO_UPCOMING_OBLIGATIONS,
} from '../data/demo-dashboard-data'

const OBLIGATION_BADGE_MAP: Record<
  ObligationStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Pendiente', variant: 'secondary' },
  due_soon: { label: 'Próximo', variant: 'outline' },
  overdue: { label: 'Vencido', variant: 'destructive' },
  partial: { label: 'Parcial', variant: 'outline' },
  paid: { label: 'Pagado', variant: 'default' },
}

export function DashboardPage() {
  const { isSupabaseReady } = useAuth()
  const [showDemoData, setShowDemoData] = useState<boolean>(!isSupabaseReady)
  const obligationsHeadingId = useId()

  const budgetRatio =
    DEMO_DASHBOARD_METRICS.monthlyExpenses / DEMO_DASHBOARD_METRICS.monthlyBudgetLimit

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resumen general"
        description="Panorama consolidado de tu agenda, asignaciones compartidas y compromisos financieros."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to={ROUTES.ORGANIZATION.DOCUMENTS_AI}>
                <FileScan className="mr-1.5 size-3.5" aria-hidden="true" />
                Importar PDF / Imagen
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to={ROUTES.ORGANIZATION.ASSIGNMENTS}>
                <Plus className="mr-1.5 size-3.5" aria-hidden="true" />
                Nueva asignación
              </Link>
            </Button>
          </>
        }
      />

      <DemoDataBanner
        isSupabaseReady={isSupabaseReady}
        showDemoData={showDemoData}
        onToggleDemoData={() => setShowDemoData((prev) => !prev)}
      />

      {!showDemoData ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <EmptyState
            icon={Calendar}
            title="Sin asignaciones próximas"
            description="Crea una asignación manual o importa un cronograma en PDF o imagen con IA para visualizar tus actividades del día."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={ROUTES.ORGANIZATION.AGENDA}>Ir a mi agenda</Link>
              </Button>
            }
          />
          <EmptyState
            icon={Wallet}
            title="Sin movimientos ni vencimientos registrados"
            description="Configura tu presupuesto mensual, cuentas u obligaciones recurrentes para hacer seguimiento a tus finanzas personales."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={ROUTES.FINANCE.OVERVIEW}>Configurar finanzas</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* Franja compacta de métricas clave (sin exceso de tarjetas individuales) */}
          <section
            aria-label="Indicadores financieros y de presupuesto del mes"
            className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
          >
            <div className="p-4 sm:border-b sm:border-border lg:border-b-0">
              <p className="text-xs font-medium text-muted-foreground">Ingresos del mes (Demo)</p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(DEMO_DASHBOARD_METRICS.monthlyIncome)}
              </p>
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                Salarios y honorarios registrados
              </p>
            </div>

            <div className="p-4 sm:border-b sm:border-l sm:border-border lg:border-b-0 lg:border-l-0">
              <p className="text-xs font-medium text-muted-foreground">Egresos del mes (Demo)</p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(DEMO_DASHBOARD_METRICS.monthlyExpenses)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Balance neto:{' '}
                <span className="font-medium text-foreground tabular-nums">
                  {formatCurrency(
                    DEMO_DASHBOARD_METRICS.monthlyIncome - DEMO_DASHBOARD_METRICS.monthlyExpenses,
                  )}
                </span>
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Presupuesto disponible (Demo)
                </p>
                <span className="text-xs font-medium text-foreground tabular-nums">
                  {formatPercent(budgetRatio)} usado
                </span>
              </div>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(DEMO_DASHBOARD_METRICS.availableBudget)}
              </p>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={Math.round(budgetRatio * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Porcentaje de presupuesto mensual consumido"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.min(100, Math.round(budgetRatio * 100))}%` }}
                />
              </div>
            </div>

            <div className="p-4 sm:border-l sm:border-border lg:border-l-0">
              <p className="text-xs font-medium text-muted-foreground">Deudas pendientes (Demo)</p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(DEMO_DASHBOARD_METRICS.totalPendingDebt)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {DEMO_DASHBOARD_METRICS.pendingObligationsCount} obligaciones próximas a vencer
              </p>
            </div>
          </section>

          {/* Alerta contextual sobria */}
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-foreground">
              <AlertCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                <strong>Alerta de demostración:</strong> El canon de arrendamiento vence el 10 de
                noviembre ({formatCurrency(1_850_000)}).
              </span>
            </div>
            <Link
              to={ROUTES.FINANCE.OBLIGATIONS}
              className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline"
            >
              Revisar obligaciones
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Grilla principal de trabajo */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Columna izquierda: Agenda del día + Flujo mensual */}
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Próximas asignaciones (Demo)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Actividades personales y de tus organizaciones
                    </p>
                  </div>
                  <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
                    <Link to={ROUTES.ORGANIZATION.AGENDA}>
                      Ver agenda
                      <ArrowUpRight className="ml-1 size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>

                <ul className="divide-y divide-border">
                  {DEMO_UPCOMING_ASSIGNMENTS.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-medium text-foreground">
                            {item.title}
                          </p>
                          {item.organizationName ? (
                            <Badge variant="secondary" className="text-[11px] font-normal">
                              <Building2 className="mr-1 size-3" aria-hidden="true" />
                              {item.organizationName}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[11px] font-normal">
                              {item.category}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" aria-hidden="true" />
                            {item.startsAt} – {item.endsAt}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" aria-hidden="true" />
                            {item.location}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-lg border border-border bg-card p-4">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Ingresos vs. egresos semestrales (Demo)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Comparativa mensual de flujo de caja personal
                    </p>
                  </div>
                  <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
                    <Link to={ROUTES.FINANCE.REPORTS}>Informes</Link>
                  </Button>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[...DEMO_CASHFLOW_SERIES]}
                      margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.25} />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        tickFormatter={(val: number) => `${(val / 1_000_000).toFixed(1)}M`}
                      />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="ingresos"
                        name="Ingresos"
                        fill="var(--color-chart-2)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                      />
                      <Bar
                        dataKey="egresos"
                        name="Egresos"
                        fill="var(--color-chart-1)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            {/* Columna derecha: Próximos vencimientos + Accesos rápidos */}
            <div className="space-y-6 lg:col-span-5">
              <section className="rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
                  <div>
                    <h2 id={obligationsHeadingId} className="text-sm font-semibold text-foreground">
                      Próximos vencimientos (Demo)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Obligaciones y cuentas por pagar del mes
                    </p>
                  </div>
                  <ReceiptText className="size-4 text-muted-foreground" aria-hidden="true" />
                </div>

                <div
                  role="region"
                  aria-labelledby={obligationsHeadingId}
                  tabIndex={0}
                  className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Obligación</TableHead>
                        <TableHead>Vence</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                        <TableHead className="text-right">Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {DEMO_UPCOMING_OBLIGATIONS.map((item) => {
                        const badgeInfo = OBLIGATION_BADGE_MAP[item.status]
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              <span className="block text-xs text-foreground">{item.name}</span>
                              <span className="block text-[11px] text-muted-foreground">
                                {item.category}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {item.dueDate}
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium tabular-nums whitespace-nowrap">
                              {formatCurrency(item.pendingBalance)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant={badgeInfo.variant}
                                className="text-[11px] font-normal"
                              >
                                {badgeInfo.label}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </section>

              {/* Accesos rápidos sobrios */}
              <section className="rounded-lg border border-border bg-card p-4">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Accesos rápidos
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" size="sm" className="justify-start text-xs">
                    <Link to={ROUTES.FINANCE.TRANSACTIONS}>Registrar ingreso / gasto</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="justify-start text-xs">
                    <Link to={ROUTES.FINANCE.BUDGET}>Presupuesto mensual</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="justify-start text-xs">
                    <Link to={ROUTES.ORGANIZATION.ORGANIZATIONS}>Mis organizaciones</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="justify-start text-xs">
                    <Link to={ROUTES.SETTINGS.GOOGLE_CALENDAR}>Google Calendar</Link>
                  </Button>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
