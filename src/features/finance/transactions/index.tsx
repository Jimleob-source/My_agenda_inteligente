import { format, parseISO, startOfMonth, subDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowDownRight, ArrowUpRight, DollarSign, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency } from '@/lib/utils'
import type { TransactionWithDetails } from '../api/finance-api'
import {
  useCreateTransaction,
  useDeleteTransaction,
  useUpdateTransaction,
  useUserAccounts,
  useUserCategories,
  useUserTransactions,
} from '../hooks/use-finance'

type TransactionsPeriod = 'last_30_days' | 'this_month' | 'last_90_days' | 'all'

function resolveTransactionsStartDate(period: TransactionsPeriod): string | undefined {
  const today = new Date()
  if (period === 'last_30_days') return format(subDays(today, 30), 'yyyy-MM-dd')
  if (period === 'this_month') return format(startOfMonth(today), 'yyyy-MM-dd')
  if (period === 'last_90_days') return format(subDays(today, 90), 'yyyy-MM-dd')
  return undefined
}

export function FinanceTransactionsPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Filtros de historial
  const [filterAccountId, setFilterAccountId] = useState<string>(
    () => searchParams.get('account') || 'all',
  )
  const [filterPeriod, setFilterPeriod] = useState<TransactionsPeriod>('last_30_days')
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all')

  // Form state
  const [txType, setTxType] = useState<'income' | 'expense'>('expense')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [categoryId, setCategoryId] = useState('none')
  const [accountId, setAccountId] = useState('none')

  const {
    data: transactions = [],
    isLoading,
    error,
  } = useUserTransactions(user?.id, 500, {
    accountId: filterAccountId !== 'all' ? filterAccountId : undefined,
    startDate: resolveTransactionsStartDate(filterPeriod),
    transactionType: filterType !== 'all' ? filterType : undefined,
  })
  const { data: categories = [] } = useUserCategories(user?.id)
  const { data: accounts = [] } = useUserAccounts(user?.id)

  const handleAccountFilterChange = (val: string) => {
    setFilterAccountId(val)
    if (val === 'all') {
      searchParams.delete('account')
    } else {
      searchParams.set('account', val)
    }
    setSearchParams(searchParams, { replace: true })
  }

  const createMutation = useCreateTransaction()
  const updateMutation = useUpdateTransaction()
  const deleteMutation = useDeleteTransaction()

  const isSaving = createMutation.isPending || updateMutation.isPending
  const filteredCategories = categories.filter((c) => c.transaction_type === txType)

  const handleTxTypeChange = (nextType: 'income' | 'expense') => {
    setTxType(nextType)
    if (categoryId && categoryId !== 'none') {
      const selectedCategory = categories.find((c) => c.id === categoryId)
      if (selectedCategory && selectedCategory.transaction_type !== nextType) {
        setCategoryId('none')
      }
    }
  }

  const handleOpenCreate = () => {
    setEditingId(null)
    setTxType('expense')
    setDescription('')
    setAmount('')
    setDate(format(new Date(), 'yyyy-MM-dd'))
    setCategoryId('none')
    setAccountId('none')
    setDialogOpen(true)
  }

  const handleOpenEdit = (tx: TransactionWithDetails) => {
    setEditingId(tx.id)
    setTxType(tx.transaction_type)
    setDescription(tx.description)
    setAmount(String(tx.amount))
    setDate(tx.transaction_date.slice(0, 10))
    setCategoryId(tx.category_id || 'none')
    setAccountId(tx.account_id || 'none')
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const trimmedDescription = description.trim()
    if (!trimmedDescription) {
      toast.error('Ingresa una descripción para el movimiento.')
      return
    }

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Ingresa un monto válido mayor a 0.')
      return
    }

    const resolvedCategoryId = categoryId && categoryId !== 'none' ? categoryId : null
    const resolvedAccountId = accountId && accountId !== 'none' ? accountId : null

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          updates: {
            transaction_type: txType,
            description: trimmedDescription,
            amount: parsedAmount,
            transaction_date: date,
            category_id: resolvedCategoryId,
            account_id: resolvedAccountId,
          },
        })
        toast.success('Movimiento actualizado con éxito.')
      } else {
        await createMutation.mutateAsync({
          user_id: user.id,
          transaction_type: txType,
          description: trimmedDescription,
          amount: parsedAmount,
          transaction_date: date,
          category_id: resolvedCategoryId,
          account_id: resolvedAccountId,
          is_transfer: false,
        })

        toast.success(
          txType === 'income' ? 'Ingreso registrado con éxito.' : 'Gasto registrado con éxito.',
        )
      }
      setDialogOpen(false)
      setEditingId(null)
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : editingId
            ? 'Error al actualizar el movimiento.'
            : 'Error al registrar el movimiento.',
      )
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Movimiento eliminado.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al eliminar.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ingresos y Gastos"
        description="Registra tus flujos de dinero clasificados por categorías y cuentas, manteniendo total privacidad financiera."
        actions={
          <Button onClick={handleOpenCreate} size="sm">
            <Plus className="mr-1.5 size-4" />
            Nuevo movimiento
          </Button>
        }
      />

      {/* Filtros de cuenta, período y tipo */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={filterAccountId} onValueChange={handleAccountFilterChange}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue placeholder="Todas las cuentas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las cuentas</SelectItem>
              {accounts.map((acc) => (
                <SelectItem key={acc.id} value={acc.id}>
                  {acc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filterPeriod}
            onValueChange={(v) => setFilterPeriod(v as TransactionsPeriod)}
          >
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="last_30_days">Último mes (30 días)</SelectItem>
              <SelectItem value="this_month">Este mes</SelectItem>
              <SelectItem value="last_90_days">Últimos 3 meses</SelectItem>
              <SelectItem value="all">Todo el historial</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filterType}
            onValueChange={(v) => setFilterType(v as 'all' | 'income' | 'expense')}
          >
            <SelectTrigger className="h-8 w-32 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="income">Solo ingresos</SelectItem>
              <SelectItem value="expense">Solo gastos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <span className="text-xs text-muted-foreground">
          {transactions.length} {transactions.length === 1 ? 'movimiento' : 'movimientos'}
        </span>
      </div>

      {/* Historial de transacciones */}
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          icon={DollarSign}
          title="Error al consultar movimientos"
          description={
            error instanceof Error ? error.message : 'No se pudo conectar a la base de datos.'
          }
        />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={DollarSign}
          title="Sin transacciones registradas"
          description="Aún no has registrado ingresos ni gastos. Comienza agregando tu primer movimiento."
          action={
            <Button onClick={handleOpenCreate} size="sm">
              <Plus className="mr-1.5 size-4" />
              Registrar movimiento
            </Button>
          }
        />
      ) : (
        <div className="rounded-md border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Cuenta</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead className="w-20 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => {
                const isIncome = t.transaction_type === 'income'

                return (
                  <TableRow
                    key={t.id}
                    className="cursor-pointer"
                    onClick={() => handleOpenEdit(t)}
                  >
                    <TableCell className="font-medium text-xs flex items-center gap-2">
                      <div
                        className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                          isIncome
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-rose-500/10 text-rose-600'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownRight className="size-3.5" />
                        ) : (
                          <ArrowUpRight className="size-3.5" />
                        )}
                      </div>
                      <span className="truncate">{t.description}</span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {t.category ? (
                        <Badge variant="outline" className="text-[10px]">
                          {t.category.name}
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {t.account?.name || 'General'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(parseISO(t.transaction_date), "d 'de' MMM, yyyy", { locale: es })}
                    </TableCell>
                    <TableCell
                      className={`text-right text-xs font-semibold whitespace-nowrap tabular-nums ${
                        isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatCurrency(t.amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleOpenEdit(t)
                          }}
                          aria-label="Editar movimiento"
                          title="Editar movimiento"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleDelete(t.id)
                          }}
                          aria-label="Eliminar movimiento"
                          title="Eliminar movimiento"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Diálogo de Crear / Editar Movimiento */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingId ? 'Editar movimiento financiero' : 'Registrar movimiento financiero'}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Modifica el tipo, descripción, monto, fecha, categoría o cuenta de este movimiento.'
                : 'Añade un ingreso o egreso personal a tu control financiero.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={txType === 'expense' ? 'default' : 'outline'}
                onClick={() => handleTxTypeChange('expense')}
                className="text-xs"
              >
                Gasto / Egreso
              </Button>
              <Button
                type="button"
                variant={txType === 'income' ? 'default' : 'outline'}
                onClick={() => handleTxTypeChange('income')}
                className="text-xs"
              >
                Ingreso
              </Button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Descripción</label>
              <Input
                placeholder="Ej. Salario quincenal o Almuerzo de trabajo"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Valor ($)</label>
                <CurrencyInput
                  placeholder="0"
                  value={amount}
                  onValueChange={setAmount}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">Fecha</label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Categoría</label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Sin categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin categoría</SelectItem>
                    {filteredCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">Cuenta</label>
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="General" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General (sin cuenta)</SelectItem>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSaving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? 'Guardando...'
                  : editingId
                    ? 'Guardar cambios'
                    : 'Guardar movimiento'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
