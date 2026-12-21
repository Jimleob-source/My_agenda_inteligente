import { format } from 'date-fns'
import { ArrowLeftRight, Info } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import { CurrencyInput } from '@/components/ui/currency-input'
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
import type { FinancialAccountWithBalance } from '../../api/finance-api'
import { useTransferBetweenAccounts } from '../../hooks/use-finance'

interface AccountTransferDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: FinancialAccountWithBalance[]
}

export function AccountTransferDialog({
  open,
  onOpenChange,
  accounts,
}: AccountTransferDialogProps) {
  const { user } = useAuth()
  const transferMutation = useTransferBetweenAccounts()

  const [fromAccountId, setFromAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [notes, setNotes] = useState('')

  const fromAccount = accounts.find((a) => a.id === fromAccountId)
  const toAccount = accounts.find((a) => a.id === toAccountId)

  const formatCurrency = (val: number, curr = 'COP') =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: curr,
      maximumFractionDigits: 0,
    }).format(val)

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFromAccountId('')
      setToAccountId('')
      setAmount('')
      setDate(format(new Date(), 'yyyy-MM-dd'))
      setNotes('')
    }
    onOpenChange(nextOpen)
  }

  const handleFromChange = (val: string) => {
    setFromAccountId(val)
    if (val === toAccountId) {
      setToAccountId('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    if (!fromAccount || !toAccount) {
      toast.error('Selecciona la cuenta de origen y la cuenta de destino')
      return
    }
    if (fromAccount.id === toAccount.id) {
      toast.error('La cuenta origen y destino deben ser diferentes')
      return
    }

    const numericAmount = Number(amount) || 0
    if (numericAmount <= 0) {
      toast.error('Ingresa un monto mayor a 0')
      return
    }

    try {
      await transferMutation.mutateAsync({
        userId: user.id,
        fromAccountId: fromAccount.id,
        fromAccountName: fromAccount.name,
        toAccountId: toAccount.id,
        toAccountName: toAccount.name,
        amount: numericAmount,
        date,
        notes: notes.trim() || undefined,
      })
      toast.success(
        `Transferencia de ${formatCurrency(numericAmount, fromAccount.currency)} registrada (${fromAccount.name} → ${toAccount.name})`,
      )
      handleOpenChange(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar la transferencia'
      toast.error(msg)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeftRight className="h-5 w-5 text-primary" />
              Transferir entre cuentas
            </DialogTitle>
            <DialogDescription>
              Mueve dinero entre tus cuentas (por ejemplo, retirar a Efectivo o pasar a otra cuenta).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Cuenta origen</label>
                {fromAccount ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Disponible: {formatCurrency(fromAccount.current_balance, fromAccount.currency)}
                  </span>
                ) : null}
              </div>
              <Select value={fromAccountId} onValueChange={handleFromChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona cuenta origen" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} ({formatCurrency(acc.current_balance, acc.currency)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Cuenta destino</label>
              <Select value={toAccountId} onValueChange={setToAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona cuenta destino" />
                </SelectTrigger>
                <SelectContent>
                  {accounts
                    .filter((acc) => acc.id !== fromAccountId)
                    .map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(acc.current_balance, acc.currency)})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Monto</label>
                <CurrencyInput
                  value={amount}
                  onValueChange={setAmount}
                  placeholder="0"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Fecha</label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Nota (opcional)</label>
              <Input
                placeholder="Ej. Retiro en cajero, recarga efectivo..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              <p>
                Esta transferencia actualiza el saldo de ambas cuentas y <strong>no afecta</strong>{' '}
                tus gastos ni tu presupuesto mensual.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={transferMutation.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={transferMutation.isPending}>
              {transferMutation.isPending ? 'Transfiriendo...' : 'Confirmar transferencia'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
