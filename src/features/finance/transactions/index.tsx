import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowDownRight, ArrowUpRight, DollarSign, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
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
import {
  useCreateTransaction,
  useDeleteTransaction,
  useUserAccounts,
  useUserCategories,
  useUserTransactions,
} from '../hooks/use-finance'

export function FinanceTransactionsPage() {
  const { user } = useAuth()
  const [dialogOpen, setDialogOpen] = useState(false)

  // Form state
  const [txType, setTxType] = useState<'income' | 'expense'>('expense')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')

  const { data: transactions = [], isLoading, error } = useUserTransactions(user?.id)
  const { data: categories = [] } = useUserCategories(user?.id)
  const { data: accounts = [] } = useUserAccounts(user?.id)

  const createMutation = useCreateTransaction()
  const deleteMutation = useDeleteTransaction()

  const filteredCategories = categories.filter((c) => c.transaction_type === txType)

  const handleOpenCreate = () => {
    setDescription('')
    setAmount('')
    setDate(format(new Date(), 'yyyy-MM-dd'))
    setCategoryId('')
    setAccountId('')
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Ingresa un monto válido mayor a 0.')
      return
    }

    try {
      await createMutation.mutateAsync({
        user_id: user.id,
        transaction_type: txType,
        description: description.trim(),
        amount: parsedAmount,
        transaction_date: date,
        category_id: categoryId || null,
        account_id: accountId || null,
        is_transfer: false,
      })

      toast.success(
        txType === 'income' ? 'Ingreso registrado con éxito.' : 'Gasto registrado con éxito.',
      )
      setDialogOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al registrar el movimiento.')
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
                <TableHead className="w-12 text-center"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => {
                const isIncome = t.transaction_type === 'income'

                return (
                  <TableRow key={t.id}>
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
                      {format(new Date(t.transaction_date), "d 'de' MMM, yyyy", { locale: es })}
                    </TableCell>
                    <TableCell
                      className={`text-right text-xs font-semibold whitespace-nowrap tabular-nums ${
                        isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatCurrency(t.amount)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(t.id)}
                        aria-label="Eliminar movimiento"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Diálogo de Nuevo Movimiento */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar movimiento financiero</DialogTitle>
            <DialogDescription>
              Añade un ingreso o egreso personal a tu control financiero.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={txType === 'expense' ? 'default' : 'outline'}
                onClick={() => setTxType('expense')}
                className="text-xs"
              >
                Gasto / Egreso
              </Button>
              <Button
                type="button"
                variant={txType === 'income' ? 'default' : 'outline'}
                onClick={() => setTxType('income')}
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
                <Input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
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
                    <SelectValue placeholder="Opcional" />
                  </SelectTrigger>
                  <SelectContent>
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
                disabled={createMutation.isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Guardar movimiento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
