import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  DollarSign,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/providers'
import { PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/lib/constants'
import {
  useFinancialOverviewSummary,
  useUserAccounts,
  useUserTransactions,
} from '../hooks/use-finance'

export function FinanceOverviewPage() {
  const { user } = useAuth()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)

  const monthNames = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ]

  const monthStr = `${year}-${String(month).padStart(2, '0')}`

  const { data: summary, isLoading: isLoadingSummary } = useFinancialOverviewSummary(
    user?.id,
    monthStr,
  )
  const { data: accounts = [], isLoading: isLoadingAccounts } = useUserAccounts(user?.id)
  const { data: recentTransactions = [], isLoading: isLoadingTransactions } = useUserTransactions(
    user?.id,
    5,
  )

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12)
      setYear((y) => y - 1)
    } else {
      setMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1)
      setYear((y) => y + 1)
    } else {
      setMonth((m) => m + 1)
    }
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const budgetProgress =
    summary && summary.monthlyBudgetLimit > 0
      ? Math.min(100, Math.round((summary.budgetSpent / summary.monthlyBudgetLimit) * 100))
      : 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resumen financiero"
        description="Vista consolidada de tu patrimonio, flujo de caja y estado del presupuesto mensual."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border bg-card p-1 text-sm shadow-sm">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handlePrevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="w-28 text-center font-medium">
                {monthNames[month - 1]} {year}
              </span>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button asChild size="sm">
              <Link to={ROUTES.FINANCE.TRANSACTIONS}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nueva transacción
              </Link>
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Balance en Cuentas */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total en cuentas
            </CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <div className="text-2xl font-bold">
                {formatCurrency(summary?.totalAccountsBalance || 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {accounts.length} {accounts.length === 1 ? 'cuenta activa' : 'cuentas activas'}
            </p>
          </CardContent>
        </Card>

        {/* Ingresos Mes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ingresos del mes
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(summary?.incomeThisMonth || 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {monthNames[month - 1]} {year}
            </p>
          </CardContent>
        </Card>

        {/* Egresos Mes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Gastos del mes
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                -{formatCurrency(summary?.expensesThisMonth || 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Excluye transferencias entre cuentas
            </p>
          </CardContent>
        </Card>

        {/* Flujo Neto */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Balance neto
            </CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <div
                className={`text-2xl font-bold ${
                  (summary?.netBalance || 0) >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {(summary?.netBalance || 0) >= 0 ? '+' : ''}
                {formatCurrency(summary?.netBalance || 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Ingresos vs gastos este mes</p>
          </CardContent>
        </Card>
      </div>

      {/* Grid Central: Presupuesto & Cuentas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Presupuesto mensual */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Presupuesto mensual</CardTitle>
              <CardDescription>
                Límite y ejecución presupuestal de {monthNames[month - 1]} {year}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to={ROUTES.FINANCE.BUDGET}>Gestionar presupuesto</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoadingSummary ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2 w-full" />
              </div>
            ) : summary && summary.monthlyBudgetLimit > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-muted-foreground">
                    Gastado: {formatCurrency(summary.budgetSpent)}
                  </span>
                  <span className="font-semibold">
                    Límite: {formatCurrency(summary.monthlyBudgetLimit)}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full transition-all ${
                      budgetProgress > 90
                        ? 'bg-rose-500'
                        : budgetProgress > 75
                          ? 'bg-amber-500'
                          : 'bg-primary'
                    }`}
                    style={{ width: `${budgetProgress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Disponible:{' '}
                    {formatCurrency(Math.max(0, summary.monthlyBudgetLimit - summary.budgetSpent))}
                  </span>
                  <span>{budgetProgress}% consumido</span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed p-6 text-center">
                <PiggyBank className="mx-auto h-8 w-8 text-muted-foreground/60" />
                <p className="mt-2 text-sm font-medium">
                  Aún no has configurado un presupuesto para este mes
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Establece topes mensuales por categoría para controlar tus gastos.
                </p>
                <Button size="sm" variant="outline" className="mt-4" asChild>
                  <Link to={ROUTES.FINANCE.BUDGET}>Definir presupuesto</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cuentas Financieras */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Cuentas</CardTitle>
              <CardDescription>Saldos disponibles</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to={ROUTES.FINANCE.ACCOUNTS}>Ver todas</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoadingAccounts ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : accounts.length === 0 ? (
              <div className="py-4 text-center text-sm text-muted-foreground">
                <p>No tienes cuentas registradas.</p>
                <Button size="sm" variant="link" asChild className="mt-1">
                  <Link to={ROUTES.FINANCE.ACCOUNTS}>Crear primera cuenta</Link>
                </Button>
              </div>
            ) : (
              accounts.slice(0, 4).map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between rounded-lg border p-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      {acc.account_type === 'credit_card' ? (
                        <CreditCard className="h-4 w-4" />
                      ) : (
                        <Wallet className="h-4 w-4" />
                      )}
                    </div>
                    <div className="truncate">
                      <p className="font-medium truncate">{acc.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {acc.account_type.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold shrink-0 tabular-nums">
                    {formatCurrency(Number(acc.current_balance))}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Movimientos Recientes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold">Últimos movimientos</CardTitle>
            <CardDescription>Transacciones registradas recientemente</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to={ROUTES.FINANCE.TRANSACTIONS}>Ver historial completo</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {isLoadingTransactions ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No hay movimientos registrados recientemente.
            </div>
          ) : (
            <div className="divide-y rounded-lg border">
              {recentTransactions.map((tx) => {
                const isIncome = tx.transaction_type === 'income'
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 text-sm hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          isIncome
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-rose-500/10 text-rose-600'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {tx.category?.name || 'Sin categoría'} ·{' '}
                          {tx.account?.name || 'Sin cuenta'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(Number(tx.amount))}
                      </p>
                      <p className="text-xs text-muted-foreground">{tx.transaction_date}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
