import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ListFilter,
  PieChart,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CurrencyInput } from '@/components/ui/currency-input'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useCreateCategory,
  useCreateDefaultExpenseCategories,
  useFinancialOverviewSummary,
  useMonthlyBudget,
  useMonthlyExpensesBreakdown,
  useSaveMonthlyBudget,
  useUserCategories,
} from '../hooks/use-finance'

interface BudgetCategoryRow {
  category_id: string
  allocated_amount: number
}

const CATEGORY_COLOR_PALETTE = [
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  '#06b6d4',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
] as const

export function FinanceBudgetPage() {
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

  const { data: budgetData, isLoading: isLoadingBudget } = useMonthlyBudget(user?.id, monthStr)
  const { data: summary } = useFinancialOverviewSummary(user?.id, monthStr)
  const { data: categories = [] } = useUserCategories(user?.id)
  const saveBudgetMutation = useSaveMonthlyBudget()
  const createCategoryMutation = useCreateCategory()
  const createDefaultCategoriesMutation = useCreateDefaultExpenseCategories()

  const [totalAmount, setTotalAmount] = useState<string>('')
  const [categoryBudgets, setCategoryBudgets] = useState<BudgetCategoryRow[]>([])
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryColor, setNewCategoryColor] = useState<string>(CATEGORY_COLOR_PALETTE[0])

  // Modal Desglose de gastos ejecutados
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [breakdownCategoryFilter, setBreakdownCategoryFilter] = useState<string>('all')
  const [breakdownSourceFilter, setBreakdownSourceFilter] = useState<
    'all' | 'transaction' | 'credit_card'
  >('all')

  const { data: monthlyExpenses = [], isLoading: isLoadingBreakdown } = useMonthlyExpensesBreakdown(
    user?.id,
    monthStr,
    breakdownOpen,
  )

  const openExpensesBreakdown = (categoryFilter = 'all') => {
    setBreakdownCategoryFilter(categoryFilter)
    setBreakdownSourceFilter('all')
    setBreakdownOpen(true)
  }

  const filteredBreakdown = monthlyExpenses.filter((item) => {
    if (breakdownSourceFilter !== 'all' && item.source !== breakdownSourceFilter) {
      return false
    }
    if (breakdownCategoryFilter === 'uncategorized') {
      return !item.category_id
    }
    if (breakdownCategoryFilter !== 'all') {
      return item.category_id === breakdownCategoryFilter
    }
    return true
  })

  const filteredBreakdownTotal = filteredBreakdown.reduce((sum, item) => sum + item.amount, 0)
  const filteredAccountsTotal = filteredBreakdown
    .filter((i) => i.source === 'transaction')
    .reduce((sum, item) => sum + item.amount, 0)
  const filteredCardsTotal = filteredBreakdown
    .filter((i) => i.source === 'credit_card')
    .reduce((sum, item) => sum + item.amount, 0)

  // Clave del presupuesto cargado para sincronizar estado sin setState en el cuerpo síncrono del efecto
  const [syncedKey, setSyncedKey] = useState<string>('')

  // Sincronizar estado cuando cambia el presupuesto cargado
  const currentKey = `${monthStr}-${budgetData?.id || 'none'}`
  if (syncedKey !== currentKey && !isLoadingBudget) {
    setSyncedKey(currentKey)
    if (budgetData) {
      setTotalAmount(String(budgetData.total_amount || ''))
      setCategoryBudgets(
        budgetData.categories
          ? budgetData.categories.map((c) => ({
              category_id: c.category_id,
              allocated_amount: Number(c.allocated_amount),
            }))
          : [],
      )
    } else {
      setTotalAmount('')
      setCategoryBudgets([])
    }
  }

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

  const expenseCategories = categories.filter((c) => c.transaction_type === 'expense')

  const handleAddCategoryRow = () => {
    if (expenseCategories.length === 0) {
      setCategoryDialogOpen(true)
      return
    }
    const unusedCat = expenseCategories.find(
      (c) => !categoryBudgets.some((row) => row.category_id === c.id),
    )
    if (unusedCat) {
      setCategoryBudgets((prev) => [...prev, { category_id: unusedCat.id, allocated_amount: 0 }])
    } else {
      toast.info('Todas tus categorías ya están asignadas. Crea una nueva categoría si la necesitas.')
    }
  }

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    const trimmedName = newCategoryName.trim()
    if (!trimmedName) {
      toast.error('Ingresa un nombre para la categoría')
      return
    }

    try {
      const created = await createCategoryMutation.mutateAsync({
        user_id: user.id,
        name: trimmedName,
        transaction_type: 'expense',
        color: newCategoryColor,
        is_default: false,
      })
      setCategoryBudgets((prev) => [...prev, { category_id: created.id, allocated_amount: 0 }])
      setNewCategoryName('')
      setNewCategoryColor(CATEGORY_COLOR_PALETTE[0])
      setCategoryDialogOpen(false)
      toast.success(`Categoría "${created.name}" creada y agregada al presupuesto`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear la categoría'
      toast.error(msg)
    }
  }

  const handleCreateDefaultCategories = async () => {
    if (!user) return
    try {
      await createDefaultCategoriesMutation.mutateAsync(user.id)
      toast.success('Categorías de gasto sugeridas creadas')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear las categorías sugeridas'
      toast.error(msg)
    }
  }

  const handleRemoveCategoryRow = (index: number) => {
    setCategoryBudgets((prev) => prev.filter((_, i) => i !== index))
  }

  const handleCategoryChange = (index: number, catId: string) => {
    setCategoryBudgets((prev) =>
      prev.map((row, i) => (i === index ? { ...row, category_id: catId } : row)),
    )
  }

  const handleAmountChange = (index: number, val: number) => {
    setCategoryBudgets((prev) =>
      prev.map((row, i) => (i === index ? { ...row, allocated_amount: val } : row)),
    )
  }

  const totalAllocated = categoryBudgets.reduce((acc, row) => acc + (row.allocated_amount || 0), 0)

  const handleSave = async () => {
    if (!user) return
    const parsedTotal = Number(totalAmount)
    if (isNaN(parsedTotal) || parsedTotal <= 0) {
      toast.error('Ingresa un monto total válido para el presupuesto')
      return
    }

    try {
      await saveBudgetMutation.mutateAsync({
        userId: user.id,
        monthStr,
        name: `Presupuesto ${monthNames[month - 1]} ${year}`,
        totalAmount: parsedTotal,
        categoryAllocations: categoryBudgets
          .filter((c) => c.category_id)
          .map((c) => ({
            categoryId: c.category_id,
            amount: c.allocated_amount,
          })),
      })
      toast.success('Presupuesto guardado correctamente')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar el presupuesto'
      toast.error(msg)
    }
  }

  const totalSpent = summary?.expensesThisMonth || 0
  const budgetLimit = Number(totalAmount) || 0
  const consumedPct =
    budgetLimit > 0 ? Math.min(100, Math.round((totalSpent / budgetLimit) * 100)) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Presupuesto mensual"
        description="Define topes de gasto global y por categorías para mantener control de tus finanzas."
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
            <Button onClick={handleSave} disabled={saveBudgetMutation.isPending}>
              <Save className="mr-1.5 h-4 w-4" />
              {saveBudgetMutation.isPending ? 'Guardando...' : 'Guardar presupuesto'}
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tope mensual presupuestado
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingBudget ? (
              <Skeleton className="h-8 w-36" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(budgetLimit)}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {monthNames[month - 1]} {year}
            </p>
          </CardContent>
        </Card>

        <Card
          onClick={() => openExpensesBreakdown('all')}
          className="cursor-pointer transition-colors hover:border-primary/40"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Gasto ejecutado este mes
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-primary"
              onClick={(e) => {
                e.stopPropagation()
                openExpensesBreakdown('all')
              }}
            >
              <ListFilter className="mr-1 size-3" />
              Ver desglose
            </Button>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              {formatCurrency(totalSpent)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {consumedPct}% del presupuesto consumido · Cuentas y tarjetas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {budgetLimit - totalSpent >= 0 ? 'Monto disponible' : 'Presupuesto excedido'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold tabular-nums ${
                budgetLimit - totalSpent >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {budgetLimit - totalSpent < 0 ? '-' : ''}
              {formatCurrency(Math.abs(budgetLimit - totalSpent))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {budgetLimit - totalSpent >= 0
                ? 'Margen restante para el período'
                : 'Superaste el tope mensual presupuestado'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Configuración del Presupuesto */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Panel Izquierdo: Monto Global */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Límite general</CardTitle>
            <CardDescription>
              Establece el límite máximo global de gastos permitidos este mes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Presupuesto total (COP)
              </label>
              <CurrencyInput
                className="mt-1.5 text-lg font-semibold"
                placeholder="0"
                value={totalAmount}
                onValueChange={setTotalAmount}
              />
            </div>

            <div className="rounded-lg border p-3 bg-muted/20 text-xs text-muted-foreground space-y-1.5">
              <div className="flex justify-between">
                <span>Distribuido en categorías:</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(totalAllocated)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Sin asignar:</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(Math.max(0, (Number(totalAmount) || 0) - totalAllocated))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Panel Derecho: Desglose por Categoría */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Límites por categoría</CardTitle>
              <CardDescription>
                Distribuye el presupuesto entre tus rubros de gasto habituales.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCategoryDialogOpen(true)}
              >
                <Tag className="mr-1.5 h-4 w-4" />
                Nueva categoría
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddCategoryRow}
                disabled={
                  expenseCategories.length === 0 || categoryBudgets.length >= expenseCategories.length
                }
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Asignar categoría
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {categoryBudgets.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <PieChart className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="mt-2 text-sm font-medium">Sin categorías asignadas</p>
                {expenseCategories.length === 0 ? (
                  <>
                    <p className="text-xs text-muted-foreground mt-1">
                      Aún no tienes categorías de gasto registradas. Puedes cargar un conjunto base
                      o crear tus propias categorías personalizadas.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <Button
                        size="sm"
                        onClick={handleCreateDefaultCategories}
                        disabled={createDefaultCategoriesMutation.isPending}
                      >
                        <Sparkles className="mr-1.5 h-4 w-4" />
                        {createDefaultCategoriesMutation.isPending
                          ? 'Creando...'
                          : 'Crear categorías sugeridas'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCategoryDialogOpen(true)}
                      >
                        <Plus className="mr-1.5 h-4 w-4" />
                        Crear categoría personalizada
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground mt-1">
                      Puedes asignar montos máximos por categoría (alimentación, transporte,
                      arriendo, etc.).
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <Button size="sm" variant="outline" onClick={handleAddCategoryRow}>
                        <Plus className="mr-1.5 h-4 w-4" />
                        Agregar primera categoría
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCategoryDialogOpen(true)}
                      >
                        <Tag className="mr-1.5 h-4 w-4" />
                        Nueva categoría
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {categoryBudgets.map((row, idx) => {
                  const availableForRow = expenseCategories.filter(
                    (c) =>
                      c.id === row.category_id ||
                      !categoryBudgets.some(
                        (other, otherIdx) => otherIdx !== idx && other.category_id === c.id,
                      ),
                  )

                  const allocated = Number(row.allocated_amount) || 0
                  const spentInCategory = summary?.expensesByCategory?.[row.category_id] || 0
                  const remainingInCategory = allocated - spentInCategory
                  const isOverBudget = remainingInCategory < 0
                  const categoryPct =
                    allocated > 0
                      ? Math.round((spentInCategory / allocated) * 100)
                      : spentInCategory > 0
                        ? 100
                        : 0
                  const barWidth = Math.min(100, categoryPct)

                  return (
                    <div key={idx} className="space-y-3 rounded-lg border p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <Select
                            value={row.category_id}
                            onValueChange={(val) => handleCategoryChange(idx, val)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona una categoría" />
                            </SelectTrigger>
                            <SelectContent>
                              {availableForRow.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="w-44">
                          <CurrencyInput
                            placeholder="Monto"
                            value={row.allocated_amount || ''}
                            onValueChange={(val) => handleAmountChange(idx, Number(val) || 0)}
                          />
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive h-9 w-9 shrink-0"
                          onClick={() => handleRemoveCategoryRow(idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Progreso de consumo mensual de esta categoría */}
                      <div className="space-y-1.5">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className={`h-full transition-all ${
                              isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground tabular-nums">
                              Consumido:{' '}
                              <strong
                                className={
                                  isOverBudget
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-foreground'
                                }
                              >
                                {formatCurrency(spentInCategory)}
                              </strong>{' '}
                              ({categoryPct}%)
                            </span>
                            {spentInCategory > 0 ? (
                              <button
                                type="button"
                                onClick={() => openExpensesBreakdown(row.category_id)}
                                className="text-[11px] font-medium text-primary underline-offset-2 hover:underline"
                              >
                                Ver gastos
                              </button>
                            ) : null}
                          </div>
                          <span
                            className={`font-semibold tabular-nums ${
                              isOverBudget
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isOverBudget
                              ? `Excedido: -${formatCurrency(Math.abs(remainingInCategory))}`
                              : `Disponible: ${formatCurrency(remainingInCategory)}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal Desglose de Gastos Ejecutados */}
      <Dialog open={breakdownOpen} onOpenChange={setBreakdownOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Desglose de gastos — {monthNames[month - 1]} {year}
            </DialogTitle>
            <DialogDescription>
              Detalle de todos los gastos registrados en cuentas y compras con tarjeta de crédito
              durante este mes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Filtros */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Select value={breakdownCategoryFilter} onValueChange={setBreakdownCategoryFilter}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Todas las categorías" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
                  <SelectItem value="uncategorized">Sin categoría</SelectItem>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={breakdownSourceFilter}
                onValueChange={(v) =>
                  setBreakdownSourceFilter(v as 'all' | 'transaction' | 'credit_card')
                }
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los orígenes</SelectItem>
                  <SelectItem value="transaction">Solo cuentas / efectivo</SelectItem>
                  <SelectItem value="credit_card">Solo tarjetas de crédito</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Resumen del desglose */}
            <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/20 p-3 text-xs">
              <div>
                <span className="block text-muted-foreground">Total filtrado</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatCurrency(filteredBreakdownTotal)}
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">Cuentas / Efectivo</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCurrency(filteredAccountsTotal)}
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">Tarjetas de crédito</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCurrency(filteredCardsTotal)}
                </span>
              </div>
            </div>

            {/* Lista de gastos */}
            {isLoadingBreakdown ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : filteredBreakdown.length === 0 ? (
              <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                No hay gastos ejecutados que coincidan con este filtro en {monthNames[month - 1]}{' '}
                {year}.
              </div>
            ) : (
              <div className="max-h-96 divide-y overflow-y-auto rounded-lg border">
                {filteredBreakdown.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 text-xs hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                          item.source === 'credit_card'
                            ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.source === 'credit_card' ? (
                          <CreditCard className="size-3.5" />
                        ) : (
                          <Wallet className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{item.description}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>
                            {format(parseISO(item.date), "d 'de' MMM, yyyy", { locale: es })}
                          </span>
                          <span>·</span>
                          <span>{item.source_name}</span>
                          <span>·</span>
                          <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                            {item.category_name || 'Sin categoría'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                      -{formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="flex-row items-center justify-between sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {filteredBreakdown.length}{' '}
              {filteredBreakdown.length === 1 ? 'gasto registrado' : 'gastos registrados'}
            </span>
            <Button variant="outline" size="sm" onClick={() => setBreakdownOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <form onSubmit={handleCreateCategory}>
            <DialogHeader>
              <DialogTitle>Nueva categoría de gasto</DialogTitle>
              <DialogDescription>
                Crea una categoría para organizar tu presupuesto mensual y tus movimientos.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="new-category-name">Nombre de la categoría</Label>
                <Input
                  id="new-category-name"
                  placeholder="Ej: Alimentación, Transporte, Arriendo..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Color identificador</Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLOR_PALETTE.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewCategoryColor(color)}
                      className={`h-7 w-7 rounded-full border-2 transition-transform ${
                        newCategoryColor === color
                          ? 'scale-110 border-foreground'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Seleccionar color ${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCategoryDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={createCategoryMutation.isPending}>
                {createCategoryMutation.isPending ? 'Creando...' : 'Crear categoría'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
