import { Banknote, CreditCard, Plus, ShieldCheck, Wallet } from 'lucide-react'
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
import { useCreateAccount, useUserAccounts } from '../hooks/use-finance'

export function FinanceAccountsPage() {
  const { user } = useAuth()
  const { data: accounts = [], isLoading } = useUserAccounts(user?.id)
  const createAccountMutation = useCreateAccount()

  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('')
  const [accountType, setAccountType] = useState('savings')
  const [balance, setBalance] = useState('')
  const [currency, setCurrency] = useState('COP')

  const totalBalance = accounts.reduce((acc, item) => acc + Number(item.initial_balance || 0), 0)

  const formatCurrency = (val: number, curr = 'COP') => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: curr,
      maximumFractionDigits: 0,
    }).format(val)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!name.trim()) {
      toast.error('El nombre de la cuenta es requerido')
      return
    }

    try {
      await createAccountMutation.mutateAsync({
        user_id: user.id,
        name: name.trim(),
        institution: institution.trim() || null,
        account_type: accountType,
        currency,
        initial_balance: Number(balance) || 0,
        active: true,
      })

      toast.success('Cuenta creada exitosamente')
      setName('')
      setInstitution('')
      setBalance('')
      setIsOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear la cuenta'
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
          <Button onClick={() => setIsOpen(true)}>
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
              Consolidado de {accounts.length} cuentas activas registradas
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
            <Button onClick={() => setIsOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Crear cuenta
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => (
            <Card
              key={acc.id}
              className="relative overflow-hidden transition-shadow hover:shadow-md"
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-primary" />
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      {getAccountIcon(acc.account_type)}
                    </div>
                    <div>
                      <h4 className="font-semibold text-base">{acc.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        {acc.institution || 'Entidad no especificada'}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize">
                    {acc.account_type.replace('_', ' ')}
                  </Badge>
                </div>

                <div className="mt-5">
                  <p className="text-xs text-muted-foreground">Saldo inicial</p>
                  <p className="text-2xl font-bold mt-0.5">
                    {formatCurrency(Number(acc.initial_balance), acc.currency)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Diálogo Crear Cuenta */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Nueva cuenta financiera</DialogTitle>
              <DialogDescription>
                Registra una cuenta de banco, billetera digital o efectivo.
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

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Saldo inicial
                </label>
                <Input
                  type="number"
                  step="any"
                  className="mt-1.5"
                  placeholder="0"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createAccountMutation.isPending}>
                {createAccountMutation.isPending ? 'Guardando...' : 'Crear cuenta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
