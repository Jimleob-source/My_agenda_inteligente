import { ChevronLeft, ChevronRight, PieChart, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useFinancialOverviewSummary,
  useMonthlyBudget,
  useSaveMonthlyBudget,
  useUserCategories,
} from '../hooks/use-finance'

interface BudgetCategoryRow {
  category_id: string
  allocated_amount: number
}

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

  const [totalAmount, setTotalAmount] = useState<string>('')
  const [categoryBudgets, setCategoryBudgets] = useState<BudgetCategoryRow[]>([])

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
    const unusedCat = expenseCategories.find(
      (c) => !categoryBudgets.some((row) => row.category_id === c.id),
    )
    if (unusedCat) {
      setCategoryBudgets((prev) => [...prev, { category_id: unusedCat.id, allocated_amount: 0 }])
    } else if (expenseCategories.length > 0) {
      setCategoryBudgets((prev) => [
        ...prev,
        { category_id: expenseCategories[0].id, allocated_amount: 0 },
      ])
    } else {
      toast.error('No hay categorías de gastos creadas todavía')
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

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Gasto ejecutado este mes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              {formatCurrency(totalSpent)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {consumedPct}% del presupuesto consumido
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Monto disponible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                budgetLimit - totalSpent >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(Math.max(0, budgetLimit - totalSpent))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Margen restante para el período</p>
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
              <Input
                type="number"
                step="any"
                className="mt-1.5 text-lg font-semibold"
                placeholder="0"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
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
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Límites por categoría</CardTitle>
              <CardDescription>
                Distribuye el presupuesto entre tus rubros de gasto habituales.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddCategoryRow}
              disabled={expenseCategories.length === 0}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Asignar categoría
            </Button>
          </CardHeader>
          <CardContent>
            {categoryBudgets.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <PieChart className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="mt-2 text-sm font-medium">Sin categorías asignadas</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Puedes asignar montos máximos por categoría (alimentación, transporte, arriendo,
                  etc.).
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={handleAddCategoryRow}
                  disabled={expenseCategories.length === 0}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Agregar primera categoría
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {categoryBudgets.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="flex-1">
                      <Select
                        value={row.category_id}
                        onValueChange={(val) => handleCategoryChange(idx, val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona una categoría" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="w-44">
                      <Input
                        type="number"
                        placeholder="Monto"
                        value={row.allocated_amount || ''}
                        onChange={(e) => handleAmountChange(idx, Number(e.target.value) || 0)}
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
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
