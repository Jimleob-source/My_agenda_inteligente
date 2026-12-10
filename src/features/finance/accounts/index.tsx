import { Banknote, CreditCard, Pencil, Plus, ShieldCheck, Wallet } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import type { FinancialAccountWithBalance } from '../api/finance-api'
import { useCreateAccount, useUpdateAccount, useUserAccounts } from '../hooks/use-finance'

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  savings: 'Ahorros',
  checking: 'Corriente',
  cash: 'Efectivo',
  wallet: 'Billetera digital',
  investment: 'Inversión',
}

export function FinanceAccountsPage() {
  const { user } = useAuth()
  const { data: accounts = [], isLoading } = useUserAccounts(user?.id)
  const createAccountMutation = useCreateAccount()
  const updateAccountMutation = useUpdateAccount()

  const [isOpen, setIsOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<FinancialAccountWithBalance | null>(null)
  const [balanceMode, setBalanceMode] = useState<'initial' | 'current'>('initial')
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('')
  const [accountType, setAccountType] = useState('savings')
  const [balanceInput, setBalanceInput] = useState('')
  const [currency, setCurrency] = useState('COP')

  const isSaving = createAccountMutation.isPending || updateAccountMutation.isPending

  const totalBalance = accounts.reduce((acc, item) => acc + Number(item.current_balance || 0), 0)

  const formatCurrency = (val: number, curr = 'COP') => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: curr,
      maximumFractionDigits: 0,
    }).format(val)
  }

  const handleOpenCreate = () => {
    setEditingAccount(null)
    setBalanceMode('initial')
    setName('')
    setInstitution('')
    setAccountType('savings')
    setBalanceInput('')
    setCurrency('COP')
    setIsOpen(true)
  }

  const handleOpenEdit = (acc: FinancialAccountWithBalance) => {
    setEditingAccount(acc)
    setBalanceMode('initial')
    setName(acc.name)
    setInstitution(acc.institution || '')
    setAccountType(acc.account_type)
    setBalanceInput(String(acc.initial_balance ?? 0))
    setCurrency(acc.currency || 'COP')
    setIsOpen(true)
  }

  const handleBalanceModeChange = (nextMode: 'initial' | 'current') => {
    if (!editingAccount || nextMode === balanceMode) return
    const netMovements = editingAccount.total_income - editingAccount.total_expenses
    const currentTyped = Number(balanceInput) || 0

    if (nextMode === 'current') {
      // Convertir el saldo inicial escrito al saldo disponible equivalente
      setBalanceInput(String(currentTyped + netMovements))
    } else {
      // Convertir el saldo disponible escrito al saldo inicial equivalente
      setBalanceInput(String(currentTyped - netMovements))
    }
    setBalanceMode(nextMode)
  }

  const netMovementsForEditing = editingAccount
    ? editingAccount.total_income - editingAccount.total_expenses
    : 0
  const typedNumber = Number(balanceInput) || 0
  const computedInitialBalance =
    editingAccount && balanceMode === 'current'
      ? typedNumber - netMovementsForEditing
      : typedNumber
  const computedAvailableBalance = computedInitialBalance + netMovementsForEditing

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!name.trim()) {
      toast.error('El nombre de la cuenta es requerido')
      return
    }

    try {
      if (editingAccount) {
        await updateAccountMutation.mutateAsync({
          id: editingAccount.id,
          updates: {
            name: name.trim(),
            institution: institution.trim() || null,
            account_type: accountType,
            currency,
            initial_balance: computedInitialBalance,
          },
        })
        toast.success('Cuenta actualizada exitosamente')
      } else {
        await createAccountMutation.mutateAsync({
          user_id: user.id,
          name: name.trim(),
          institution: institution.trim() || null,
          account_type: accountType,
          currency,
          initial_balance: Number(balanceInput) || 0,
          active: true,
        })
        toast.success('Cuenta creada exitosamente')
      }

      setIsOpen(false)
      setEditingAccount(null)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : editingAccount
            ? 'Error al actualizar la cuenta'
            : 'Error al crear la cuenta'
      toast.error(msg)
    }
  }

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'credit_card':
        return <CreditCard className="h-5 w-5" />
      case 'cash':
        return <Banknote className="h-5 w-5" />
      default:
        return <Wallet className="h-5 w-5" />
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cuentas financieras"
        description="Gestiona tus cuentas bancarias, billeteras digitales y efectivo."
        actions={
          <Button onClick={handleOpenCreate}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva cuenta
          </Button>
        }
      />

      {/* Tarjeta de Saldo Consolidado */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="sm:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Patrimonio líquido total
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-44" />
            ) : (
              <div className="text-3xl font-bold">{formatCurrency(totalBalance)}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Consolidado disponible de {accounts.length} cuentas activas (saldo inicial + ingresos -
              gastos)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Aislamiento y privacidad
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-start gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              Tus cuentas y saldos son 100% personales. Las organizaciones no tienen visibilidad
              sobre tus finanzas.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grid de Cuentas */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No tienes cuentas registradas"
          description="Crea tu primera cuenta de ahorros, corriente o efectivo para registrar transacciones."
          action={
            <Button onClick={handleOpenCreate}>
              <Plus className="mr-1.5 h-4 w-4" />
              Crear cuenta
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const hasMovements = acc.total_income > 0 || acc.total_expenses > 0

            return (
              <Card
                key={acc.id}
                onClick={() => handleOpenEdit(acc)}
                className="relative cursor-pointer overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-primary" />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        {getAccountIcon(acc.account_type)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-base truncate">{acc.name}</h4>
                        <p className="text-xs text-muted-foreground truncate">
                          {acc.institution || 'Entidad no especificada'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant="outline" className="text-xs">
                        {ACCOUNT_TYPE_LABELS[acc.account_type] ||
                          acc.account_type.replace('_', ' ')}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenEdit(acc)
                        }}
                        aria-label={`Editar cuenta ${acc.name}`}
                        title="Editar cuenta y saldo"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs text-muted-foreground">Saldo disponible</p>
                    <p
                      className={`text-2xl font-bold mt-0.5 tabular-nums ${
                        acc.current_balance < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-foreground'
                      }`}
                    >
                      {formatCurrency(Number(acc.current_balance), acc.currency)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                      <span>
                        Inicial: {formatCurrency(Number(acc.initial_balance), acc.currency)}
                      </span>
                      {hasMovements ? (
                        <>
                          <span>·</span>
                          <span className="text-emerald-600 dark:text-emerald-400">
                            +{formatCurrency(acc.total_income, acc.currency)}
                          </span>
                          <span className="text-rose-600 dark:text-rose-400">
                            -{formatCurrency(acc.total_expenses, acc.currency)}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Diálogo Crear / Editar Cuenta */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editingAccount ? 'Editar cuenta financiera' : 'Nueva cuenta financiera'}
              </DialogTitle>
              <DialogDescription>
                {editingAccount
                  ? 'Actualiza los datos de la cuenta o ajusta su saldo.'
                  : 'Registra una cuenta de banco, billetera digital o efectivo.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Nombre de la cuenta
                </label>
                <Input
                  className="mt-1.5"
                  placeholder="Ej. Bancolombia Nómina, Nequi, Caja fuerte"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Entidad bancaria / Institución (opcional)
                </label>
                <Input
                  className="mt-1.5"
                  placeholder="Ej. Bancolombia, Davivienda, Nu"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Tipo de cuenta
                  </label>
                  <Select value={accountType} onValueChange={setAccountType}>
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="savings">Ahorros</SelectItem>
                      <SelectItem value="checking">Corriente</SelectItem>
                      <SelectItem value="cash">Efectivo</SelectItem>
                      <SelectItem value="wallet">Billetera digital</SelectItem>
                      <SelectItem value="investment">Inversión</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Moneda
                  </label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COP">COP ($)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                {editingAccount &&
                (editingAccount.total_income > 0 || editingAccount.total_expenses > 0) ? (
                  <div className="grid grid-cols-2 gap-1.5 rounded-md border bg-muted/30 p-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={balanceMode === 'initial' ? 'default' : 'ghost'}
                      className="h-7 text-xs"
                      onClick={() => handleBalanceModeChange('initial')}
                    >
                      Editar saldo inicial
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={balanceMode === 'current' ? 'default' : 'ghost'}
                      className="h-7 text-xs"
                      onClick={() => handleBalanceModeChange('current')}
                    >
                      Fijar saldo actual
                    </Button>
                  </div>
                ) : null}

                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  {editingAccount && balanceMode === 'current'
                    ? 'Saldo disponible actual deseado'
                    : 'Saldo inicial'}
                </label>
                <Input
                  type="number"
                  step="any"
                  className="mt-1.5"
                  placeholder="0"
                  value={balanceInput}
                  onChange={(e) => setBalanceInput(e.target.value)}
                />

                {editingAccount ? (
                  <div className="rounded-md border border-border bg-muted/20 p-2.5 text-xs text-muted-foreground space-y-1">
                    <div className="flex justify-between">
                      <span>Saldo inicial guardado:</span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(computedInitialBalance, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Movimientos (+ingresos / -gastos):</span>
                      <span className="font-medium text-foreground">
                        {netMovementsForEditing >= 0 ? '+' : ''}
                        {formatCurrency(netMovementsForEditing, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-1">
                      <span className="font-medium text-foreground">Saldo disponible final:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(computedAvailableBalance, currency)}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={isSaving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? 'Guardando...'
                  : editingAccount
                    ? 'Guardar cambios'
                    : 'Crear cuenta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
