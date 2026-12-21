import { Minus, Pencil, PiggyBank, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import { CurrencyInput } from '@/components/ui/currency-input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { AccountPocket, FinancialAccountWithBalance } from '../../api/finance-api'
import {
  useCreateAccountPocket,
  useDeleteAccountPocket,
  useUpdateAccountPocket,
} from '../../hooks/use-finance'

interface AccountPocketsDialogProps {
  account: FinancialAccountWithBalance | null
  onOpenChange: (open: boolean) => void
}

type MoveAction = {
  pocketId: string
  direction: 'deposit' | 'withdraw'
}

export function AccountPocketsDialog({ account, onOpenChange }: AccountPocketsDialogProps) {
  const { user } = useAuth()
  const createPocketMutation = useCreateAccountPocket()
  const updatePocketMutation = useUpdateAccountPocket()
  const deletePocketMutation = useDeleteAccountPocket()

  // Form nuevo bolsillo
  const [newName, setNewName] = useState('')
  const [newBalance, setNewBalance] = useState('')
  const [newTarget, setNewTarget] = useState('')

  // Acción rápida meter / sacar
  const [moveAction, setMoveAction] = useState<MoveAction | null>(null)
  const [moveAmount, setMoveAmount] = useState('')

  // Edición inline de bolsillo
  const [editingPocketId, setEditingPocketId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editBalance, setEditBalance] = useState('')
  const [editTarget, setEditTarget] = useState('')

  const currency = account?.currency || 'COP'
  const isBusy =
    createPocketMutation.isPending ||
    updatePocketMutation.isPending ||
    deletePocketMutation.isPending

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(val)

  const resetLocalState = () => {
    setNewName('')
    setNewBalance('')
    setNewTarget('')
    setMoveAction(null)
    setMoveAmount('')
    setEditingPocketId(null)
  }

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      resetLocalState()
    }
    onOpenChange(open)
  }

  const handleCreatePocket = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !account) return
    if (!newName.trim()) {
      toast.error('Ingresa un nombre para el bolsillo')
      return
    }

    const initialBal = Math.max(0, Number(newBalance) || 0)
    const targetVal = newTarget.trim() ? Math.max(0, Number(newTarget) || 0) : null

    try {
      await createPocketMutation.mutateAsync({
        user_id: user.id,
        account_id: account.id,
        name: newName.trim(),
        balance: initialBal,
        target_amount: targetVal && targetVal > 0 ? targetVal : null,
        active: true,
      })
      toast.success(`Bolsillo "${newName.trim()}" creado`)
      setNewName('')
      setNewBalance('')
      setNewTarget('')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear el bolsillo'
      toast.error(msg)
    }
  }

  const handleOpenMove = (pocketId: string, direction: 'deposit' | 'withdraw') => {
    setEditingPocketId(null)
    setMoveAction({ pocketId, direction })
    setMoveAmount('')
  }

  const handleConfirmMove = async (pocket: AccountPocket) => {
    if (!moveAction) return
    const amount = Number(moveAmount) || 0
    if (amount <= 0) {
      toast.error('Ingresa un monto mayor a 0')
      return
    }

    const currentBal = Number(pocket.balance || 0)
    if (moveAction.direction === 'withdraw' && amount > currentBal) {
      toast.error('No puedes sacar más de lo que tiene este bolsillo')
      return
    }

    const nextBalance =
      moveAction.direction === 'deposit' ? currentBal + amount : Math.max(0, currentBal - amount)

    try {
      await updatePocketMutation.mutateAsync({
        id: pocket.id,
        updates: { balance: nextBalance },
      })
      toast.success(
        moveAction.direction === 'deposit'
          ? `Reservaste ${formatCurrency(amount)} en "${pocket.name}"`
          : `Liberaste ${formatCurrency(amount)} desde "${pocket.name}"`,
      )
      setMoveAction(null)
      setMoveAmount('')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar el bolsillo'
      toast.error(msg)
    }
  }

  const handleStartEdit = (pocket: AccountPocket) => {
    setMoveAction(null)
    setEditingPocketId(pocket.id)
    setEditName(pocket.name)
    setEditBalance(String(pocket.balance ?? 0))
    setEditTarget(pocket.target_amount ? String(pocket.target_amount) : '')
  }

  const handleSaveEdit = async (pocketId: string) => {
    if (!editName.trim()) {
      toast.error('El nombre del bolsillo es requerido')
      return
    }
    const nextBalance = Math.max(0, Number(editBalance) || 0)
    const nextTarget = editTarget.trim() ? Math.max(0, Number(editTarget) || 0) : null

    try {
      await updatePocketMutation.mutateAsync({
        id: pocketId,
        updates: {
          name: editName.trim(),
          balance: nextBalance,
          target_amount: nextTarget && nextTarget > 0 ? nextTarget : null,
        },
      })
      toast.success('Bolsillo actualizado')
      setEditingPocketId(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar el bolsillo'
      toast.error(msg)
    }
  }

  const handleDeletePocket = async (pocket: AccountPocket) => {
    try {
      await deletePocketMutation.mutateAsync(pocket.id)
      toast.success(
        `Bolsillo "${pocket.name}" eliminado. Su saldo volvió al disponible libre de la cuenta.`,
      )
      if (editingPocketId === pocket.id) setEditingPocketId(null)
      if (moveAction?.pocketId === pocket.id) setMoveAction(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar el bolsillo'
      toast.error(msg)
    }
  }

  return (
    <Dialog open={Boolean(account)} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-primary" />
            Bolsillos de {account?.name}
          </DialogTitle>
          <DialogDescription>
            Reserva parte del saldo de esta cuenta en bolsillos sin duplicar tu patrimonio total.
          </DialogDescription>
        </DialogHeader>

        {account ? (
          <div className="space-y-5">
            {/* Resumen de saldos de la cuenta */}
            <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/25 p-3 text-xs">
              <div>
                <span className="block text-muted-foreground">Saldo total</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCurrency(account.current_balance)}
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">En bolsillos</span>
                <span className="font-semibold text-primary tabular-nums">
                  {formatCurrency(account.pockets_balance)}
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">Libre disponible</span>
                <span
                  className={`font-semibold tabular-nums ${
                    account.free_balance < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatCurrency(account.free_balance)}
                </span>
              </div>
            </div>

            {account.free_balance < 0 ? (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                Lo reservado en bolsillos supera el saldo actual de la cuenta. Puedes liberar dinero
                de algún bolsillo para equilibrarlo.
              </p>
            ) : null}

            {/* Lista de bolsillos existentes */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Bolsillos activos ({account.pockets.length})
              </h4>

              {account.pockets.length === 0 ? (
                <div className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
                  Aún no tienes bolsillos en esta cuenta. Crea el primero abajo para apartar dinero
                  (por ejemplo: impuestos, viaje o fondo de emergencias).
                </div>
              ) : (
                <div className="space-y-2.5">
                  {account.pockets.map((pocket) => {
                    const isMoving = moveAction?.pocketId === pocket.id
                    const isEditing = editingPocketId === pocket.id
                    const target = Number(pocket.target_amount || 0)
                    const progressPct =
                      target > 0 ? Math.min(100, Math.round((Number(pocket.balance) / target) * 100)) : 0

                    return (
                      <div
                        key={pocket.id}
                        className="rounded-lg border bg-card p-3.5 space-y-2.5"
                      >
                        {isEditing ? (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-muted-foreground">
                                Editar bolsillo
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-6"
                                onClick={() => setEditingPocketId(null)}
                              >
                                <X className="size-3.5" />
                              </Button>
                            </div>
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="Nombre del bolsillo"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="text-[11px] text-muted-foreground">
                                  Saldo actual
                                </label>
                                <CurrencyInput value={editBalance} onValueChange={setEditBalance} />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] text-muted-foreground">
                                  Meta (opcional)
                                </label>
                                <CurrencyInput value={editTarget} onValueChange={setEditTarget} />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => setEditingPocketId(null)}
                              >
                                Cancelar
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 text-xs"
                                disabled={isBusy}
                                onClick={() => handleSaveEdit(pocket.id)}
                              >
                                Guardar
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{pocket.name}</p>
                                <p className="text-lg font-bold tabular-nums">
                                  {formatCurrency(Number(pocket.balance || 0))}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                  disabled={isBusy}
                                  onClick={() => handleOpenMove(pocket.id, 'deposit')}
                                >
                                  <Plus className="mr-1 size-3" />
                                  Meter
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                  disabled={isBusy || Number(pocket.balance) <= 0}
                                  onClick={() => handleOpenMove(pocket.id, 'withdraw')}
                                >
                                  <Minus className="mr-1 size-3" />
                                  Sacar
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 text-muted-foreground hover:text-foreground"
                                  onClick={() => handleStartEdit(pocket)}
                                  title="Editar bolsillo"
                                >
                                  <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 text-muted-foreground hover:text-rose-600"
                                  disabled={isBusy}
                                  onClick={() => handleDeletePocket(pocket)}
                                  title="Eliminar bolsillo"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>

                            {target > 0 ? (
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px] text-muted-foreground">
                                  <span>Meta: {formatCurrency(target)}</span>
                                  <span>{progressPct}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                  <div
                                    className="h-full rounded-full bg-primary transition-all"
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                              </div>
                            ) : null}

                            {isMoving ? (
                              <div className="flex items-center gap-2 rounded-md bg-muted/40 p-2">
                                <div className="flex-1">
                                  <CurrencyInput
                                    value={moveAmount}
                                    onValueChange={setMoveAmount}
                                    placeholder={
                                      moveAction.direction === 'deposit'
                                        ? 'Monto a reservar'
                                        : 'Monto a liberar'
                                    }
                                    autoFocus
                                  />
                                </div>
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-9 text-xs"
                                  disabled={isBusy}
                                  onClick={() => handleConfirmMove(pocket)}
                                >
                                  {moveAction.direction === 'deposit' ? 'Reservar' : 'Liberar'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  onClick={() => setMoveAction(null)}
                                >
                                  <X className="size-3.5" />
                                </Button>
                              </div>
                            ) : null}
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Formulario crear nuevo bolsillo */}
            <form
              onSubmit={handleCreatePocket}
              className="space-y-3 rounded-lg border bg-muted/20 p-3.5"
            >
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Nuevo bolsillo
              </h4>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Nombre del bolsillo</label>
                <Input
                  placeholder="Ej. Bolsillo Rappi, Vacaciones, Impuestos..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Monto inicial a reservar</label>
                  <CurrencyInput
                    value={newBalance}
                    onValueChange={setNewBalance}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Meta (opcional)</label>
                  <CurrencyInput
                    value={newTarget}
                    onValueChange={setNewTarget}
                    placeholder="0"
                  />
                </div>
              </div>
              <Button type="submit" size="sm" className="w-full" disabled={isBusy}>
                <Plus className="mr-1.5 size-4" />
                {createPocketMutation.isPending ? 'Creando...' : 'Crear bolsillo'}
              </Button>
            </form>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
