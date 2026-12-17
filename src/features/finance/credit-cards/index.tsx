import {
  CreditCard as CreditCardIcon,
  Pencil,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type { CreditCard, CreditCardPurchase } from '../api/debts-cards-api'
import {
  useCreateCardPurchase,
  useCreateCreditCard,
  useCreditCardPurchases,
  useDeleteCardPurchase,
  useDeleteCreditCard,
  useUpdateCardPurchase,
  useUpdateCreditCard,
  useUserCreditCards,
} from '../hooks/use-debts-cards'
import { useUserCategories } from '../hooks/use-finance'

export function FinanceCreditCardsPage() {
  const { user } = useAuth()
  const { data: cards = [], isLoading } = useUserCreditCards(user?.id)
  const { data: categories = [] } = useUserCategories(user?.id)
  const expenseCategories = categories.filter((c) => c.transaction_type === 'expense')
  const createCardMutation = useCreateCreditCard()
  const updateCardMutation = useUpdateCreditCard()
  const deleteCardMutation = useDeleteCreditCard()
  const createPurchaseMutation = useCreateCardPurchase()
  const updatePurchaseMutation = useUpdateCardPurchase()
  const deletePurchaseMutation = useDeleteCardPurchase()

  // Modal Crear / Editar Tarjeta
  const [isCardOpen, setIsCardOpen] = useState(false)
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null)
  const [cardToDelete, setCardToDelete] = useState<CreditCard | null>(null)
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('')
  const [lastFour, setLastFour] = useState('')
  const [creditLimit, setCreditLimit] = useState('')
  const [currentDebt, setCurrentDebt] = useState('')
  const [cutoffDay, setCutoffDay] = useState('18')
  const [paymentDay, setPaymentDay] = useState('5')

  const isSavingCard = createCardMutation.isPending || updateCardMutation.isPending

  // Modal Nueva / Editar Compra
  const [isPurchaseOpen, setIsPurchaseOpen] = useState(false)
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null)
  const [editingPurchase, setEditingPurchase] = useState<CreditCardPurchase | null>(null)
  const [purchaseToDelete, setPurchaseToDelete] = useState<CreditCardPurchase | null>(null)
  const [description, setDescription] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [installments, setInstallments] = useState('1')
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0])
  const [purchaseCategoryId, setPurchaseCategoryId] = useState('none')

  const isSavingPurchase = createPurchaseMutation.isPending || updatePurchaseMutation.isPending

  // Modal Ver Cuotas/Compras
  const [viewCardId, setViewCardId] = useState<string | null>(null)
  const [returnToViewCardId, setReturnToViewCardId] = useState<string | null>(null)
  const { data: cardPurchases = [], isLoading: isLoadingPurchases } =
    useCreditCardPurchases(viewCardId)

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const totalCardDebt = cards.reduce((acc, c) => acc + Number(c.current_balance || 0), 0)
  const totalLimit = cards.reduce((acc, c) => acc + Number(c.credit_limit || 0), 0)

  const handleOpenCreateCard = () => {
    setEditingCard(null)
    setName('')
    setInstitution('')
    setLastFour('')
    setCreditLimit('')
    setCurrentDebt('')
    setCutoffDay('18')
    setPaymentDay('5')
    setIsCardOpen(true)
  }

  const handleOpenEditCard = (card: CreditCard) => {
    setEditingCard(card)
    setName(card.name)
    setInstitution(card.institution || '')
    setLastFour(card.last_four || '')
    setCreditLimit(card.credit_limit !== null ? String(card.credit_limit) : '')
    setCurrentDebt(String(card.current_balance ?? 0))
    setCutoffDay(card.cutoff_day !== null ? String(card.cutoff_day) : '')
    setPaymentDay(card.payment_day !== null ? String(card.payment_day) : '')
    setIsCardOpen(true)
  }

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!name.trim()) {
      toast.error('El nombre de la tarjeta es requerido')
      return
    }

    const parsedCutoff = cutoffDay.trim() ? Number(cutoffDay) : null
    if (
      parsedCutoff !== null &&
      (!Number.isInteger(parsedCutoff) || parsedCutoff < 1 || parsedCutoff > 31)
    ) {
      toast.error('El día de corte debe ser un número entre 1 y 31')
      return
    }

    const parsedPayment = paymentDay.trim() ? Number(paymentDay) : null
    if (
      parsedPayment !== null &&
      (!Number.isInteger(parsedPayment) || parsedPayment < 1 || parsedPayment > 31)
    ) {
      toast.error('El día límite de pago debe ser un número entre 1 y 31')
      return
    }

    const parsedDebt = currentDebt.trim() ? Math.max(0, Number(currentDebt) || 0) : 0

    try {
      if (editingCard) {
        await updateCardMutation.mutateAsync({
          id: editingCard.id,
          updates: {
            name: name.trim(),
            institution: institution.trim() || null,
            last_four: lastFour.trim() ? lastFour.trim().slice(-4) : null,
            credit_limit: creditLimit.trim() ? Number(creditLimit) : null,
            current_balance: parsedDebt,
            cutoff_day: parsedCutoff,
            payment_day: parsedPayment,
          },
        })
        toast.success('Tarjeta de crédito actualizada')
      } else {
        await createCardMutation.mutateAsync({
          user_id: user.id,
          name: name.trim(),
          institution: institution.trim() || null,
          last_four: lastFour.trim() ? lastFour.trim().slice(-4) : null,
          credit_limit: creditLimit.trim() ? Number(creditLimit) : null,
          current_balance: parsedDebt,
          cutoff_day: parsedCutoff,
          payment_day: parsedPayment,
          active: true,
        })
        toast.success('Tarjeta de crédito agregada')
      }

      setIsCardOpen(false)
      setEditingCard(null)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : editingCard
            ? 'Error al actualizar tarjeta'
            : 'Error al registrar tarjeta'
      toast.error(msg)
    }
  }

  const handleConfirmDeleteCard = async () => {
    if (!cardToDelete) return
    try {
      await deleteCardMutation.mutateAsync(cardToDelete.id)
      toast.success('Tarjeta de crédito eliminada')
      setCardToDelete(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar la tarjeta'
      toast.error(msg)
    }
  }

  const closePurchaseDialog = () => {
    setIsPurchaseOpen(false)
    setEditingPurchase(null)
    if (returnToViewCardId) {
      setViewCardId(returnToViewCardId)
      setReturnToViewCardId(null)
    }
  }

  const handleOpenCreatePurchase = (card: CreditCard) => {
    if (viewCardId) {
      setReturnToViewCardId(viewCardId)
      setViewCardId(null)
    }
    setSelectedCard(card)
    setEditingPurchase(null)
    setDescription('')
    setTotalAmount('')
    setInstallments('1')
    setPurchaseDate(new Date().toISOString().split('T')[0])
    setPurchaseCategoryId('none')
    setIsPurchaseOpen(true)
  }

  const handleOpenEditPurchase = (purchase: CreditCardPurchase) => {
    if (viewCardId) {
      setReturnToViewCardId(viewCardId)
      setViewCardId(null)
    }
    const parentCard = cards.find((c) => c.id === purchase.card_id) ?? null
    setSelectedCard(parentCard)
    setEditingPurchase(purchase)
    setDescription(purchase.description)
    setTotalAmount(String(purchase.total_amount))
    setInstallments(String(purchase.installments || 1))
    setPurchaseDate(purchase.purchase_date.slice(0, 10))
    setPurchaseCategoryId(purchase.category_id || 'none')
    setIsPurchaseOpen(true)
  }

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    const amt = Number(totalAmount)
    if (isNaN(amt) || amt <= 0) {
      toast.error('Ingresa un monto válido para la compra')
      return
    }

    const parsedInstallments = Math.max(1, Math.min(48, Number(installments) || 1))
    const resolvedCategoryId =
      purchaseCategoryId && purchaseCategoryId !== 'none' ? purchaseCategoryId : null

    try {
      if (editingPurchase) {
        await updatePurchaseMutation.mutateAsync({
          oldPurchase: editingPurchase,
          updates: {
            description: description.trim() || 'Compra con tarjeta',
            total_amount: amt,
            installments: parsedInstallments,
            purchase_date: purchaseDate,
            category_id: resolvedCategoryId,
          },
        })
        toast.success('Compra y cuotas actualizadas correctamente')
      } else {
        if (!selectedCard) return
        await createPurchaseMutation.mutateAsync({
          purchase: {
            user_id: user.id,
            card_id: selectedCard.id,
            description: description.trim() || 'Compra con tarjeta',
            total_amount: amt,
            installments: parsedInstallments,
            purchase_date: purchaseDate,
            category_id: resolvedCategoryId,
          },
          currentCardBalance: Number(selectedCard.current_balance),
        })
        toast.success('Compra y cuotas proyectadas registradas con éxito')
      }

      setDescription('')
      setTotalAmount('')
      setInstallments('1')
      setPurchaseCategoryId('none')
      closePurchaseDialog()
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : editingPurchase
            ? 'Error al actualizar compra'
            : 'Error al registrar compra'
      toast.error(msg)
    }
  }

  const handleConfirmDeletePurchase = async () => {
    if (!purchaseToDelete) return
    try {
      await deletePurchaseMutation.mutateAsync(purchaseToDelete)
      toast.success('Compra eliminada y saldo de tarjeta actualizado')
      setPurchaseToDelete(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar la compra'
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tarjetas de crédito"
        description="Líneas de crédito rotativo, compras diferidas en cuotas, cupos y fechas de corte."
        actions={
          <Button onClick={handleOpenCreateCard}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva tarjeta
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo adeudado en tarjetas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-40" />
            ) : (
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {formatCurrency(totalCardDebt)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Consolidado de compras y cuotas diferidas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Cupo total disponible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(Math.max(0, totalLimit - totalCardDebt))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              De {formatCurrency(totalLimit)} en cupos asignados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Seguridad de plásticos
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-start gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              Nunca almacenamos números completos ni CVV. Solo los últimos 4 dígitos para
              identificación personal.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grid de Tarjetas */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
      ) : cards.length === 0 ? (
        <EmptyState
          icon={CreditCardIcon}
          title="No tienes tarjetas de crédito registradas"
          description="Agrega tus tarjetas para proyectar cuotas diferidas y controlar tus fechas de corte y pago."
          action={
            <Button onClick={handleOpenCreateCard}>
              <Plus className="mr-1.5 h-4 w-4" />
              Agregar tarjeta
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const limit = Number(c.credit_limit || 0)
            const balance = Number(c.current_balance || 0)
            const available = Math.max(0, limit - balance)
            const usagePct = limit > 0 ? Math.min(100, Math.round((balance / limit) * 100)) : 0

            return (
              <Card
                key={c.id}
                className="relative overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600" />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base font-semibold flex items-center gap-1.5">
                        <span className="truncate">{c.name}</span>
                        {c.last_four && (
                          <span className="text-xs font-mono text-muted-foreground shrink-0">
                            (•••• {c.last_four})
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs truncate">
                        {c.institution || 'Entidad no especificada'}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant="outline">{usagePct}% cupo</Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        onClick={() => handleOpenEditCard(c)}
                        aria-label={`Editar tarjeta ${c.name}`}
                        title="Editar corte, pago, cupo o deuda"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setCardToDelete(c)}
                        aria-label={`Eliminar tarjeta ${c.name}`}
                        title="Eliminar tarjeta"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        Deuda: {formatCurrency(balance)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Cupo: {formatCurrency(limit)}
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className={`h-full transition-all ${
                          usagePct > 80 ? 'bg-rose-500' : 'bg-primary'
                        }`}
                        style={{ width: `${usagePct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                      <span>Disponible: {formatCurrency(available)}</span>
                      <span>
                        Corte día {c.cutoff_day || '-'} · Pago día {c.payment_day || '-'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setViewCardId(c.id)}
                    >
                      <Receipt className="mr-1.5 h-3.5 w-3.5" />
                      Ver compras
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenCreatePurchase(c)}
                    >
                      <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
                      Registrar compra
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Crear / Editar Tarjeta */}
      <Dialog open={isCardOpen} onOpenChange={setIsCardOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSaveCard}>
            <DialogHeader>
              <DialogTitle>
                {editingCard ? 'Editar tarjeta de crédito' : 'Nueva tarjeta de crédito'}
              </DialogTitle>
              <DialogDescription>
                {editingCard
                  ? 'Modifica el día de corte, día de pago, cupo, deuda actual o datos de la tarjeta.'
                  : 'Registra tu tarjeta para calcular cupos y proyección de cuotas.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Nombre de la tarjeta
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Nu Mastercard Gold, RappiCard"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Banco / Franquicia
                  </label>
                  <Input
                    className="mt-1"
                    placeholder="Ej. Nu, Bancolombia"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Últimos 4 dígitos
                  </label>
                  <Input
                    className="mt-1 font-mono"
                    maxLength={4}
                    placeholder="4821"
                    value={lastFour}
                    onChange={(e) => setLastFour(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Cupo total (COP)
                  </label>
                  <CurrencyInput
                    className="mt-1"
                    placeholder="0"
                    value={creditLimit}
                    onValueChange={setCreditLimit}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Deuda actual (COP)
                  </label>
                  <CurrencyInput
                    className="mt-1"
                    placeholder="0"
                    value={currentDebt}
                    onValueChange={setCurrentDebt}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Día de corte (1 - 31)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    className="mt-1"
                    placeholder="18"
                    value={cutoffDay}
                    onChange={(e) => setCutoffDay(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Día límite de pago (1 - 31)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    className="mt-1"
                    placeholder="5"
                    value={paymentDay}
                    onChange={(e) => setPaymentDay(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCardOpen(false)}
                disabled={isSavingCard}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSavingCard}>
                {isSavingCard
                  ? 'Guardando...'
                  : editingCard
                    ? 'Guardar cambios'
                    : 'Crear tarjeta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmación Eliminar Tarjeta */}
      <AlertDialog
        open={Boolean(cardToDelete)}
        onOpenChange={(open) => !open && setCardToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar tarjeta de crédito?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará la tarjeta <strong>{cardToDelete?.name}</strong> junto con sus compras y
              cuotas registradas. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCardMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteCard}
              disabled={deleteCardMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCardMutation.isPending ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal Registrar / Editar Compra Diferida */}
      <Dialog
        open={isPurchaseOpen}
        onOpenChange={(open) => {
          if (!open) {
            closePurchaseDialog()
          } else {
            setIsPurchaseOpen(true)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSavePurchase}>
            <DialogHeader>
              <DialogTitle>
                {editingPurchase ? 'Editar compra con tarjeta' : 'Registrar compra con tarjeta'}
              </DialogTitle>
              <DialogDescription>
                {editingPurchase
                  ? `Modifica el valor, cuotas, fecha o descripción en ${selectedCard?.name || 'tu tarjeta'}. El saldo adeudado y las cuotas se recalcularán automáticamente.`
                  : `Compra con ${selectedCard?.name}. Se generarán las cuotas mensuales automáticamente.`}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Descripción de la compra
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Tiquetes aéreos, Televisor, Supermercado"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Monto total (COP)
                  </label>
                  <CurrencyInput
                    className="mt-1 text-base font-semibold"
                    placeholder="0"
                    value={totalAmount}
                    onValueChange={setTotalAmount}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Número de cuotas
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="48"
                    className="mt-1"
                    placeholder="1"
                    value={installments}
                    onChange={(e) => setInstallments(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Fecha de la compra
                  </label>
                  <Input
                    type="date"
                    className="mt-1"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Categoría (Presupuesto)
                  </label>
                  <Select value={purchaseCategoryId} onValueChange={setPurchaseCategoryId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Sin categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sin categoría</SelectItem>
                      {expenseCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {Number(installments) > 1 && totalAmount && (
                <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                  Valor estimado por cuota:{' '}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(Number(totalAmount) / Number(installments))}
                  </span>{' '}
                  / mes durante {installments} meses.
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closePurchaseDialog}
                disabled={isSavingPurchase}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSavingPurchase}>
                {isSavingPurchase
                  ? 'Guardando...'
                  : editingPurchase
                    ? 'Guardar cambios'
                    : 'Registrar compra'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ver Compras y Cuotas */}
      <Dialog open={Boolean(viewCardId)} onOpenChange={(open) => !open && setViewCardId(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Compras y cuotas diferidas</DialogTitle>
            <DialogDescription>
              Detalle de compras efectuadas con este plástico. Haz clic en el icono de lápiz para
              editar una compra.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            {isLoadingPurchases ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : cardPurchases.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No hay compras registradas con esta tarjeta.
              </p>
            ) : (
              <div className="divide-y rounded-lg border max-h-96 overflow-y-auto">
                {cardPurchases.map((cp) => (
                  <div
                    key={cp.id}
                    onClick={() => handleOpenEditPurchase(cp)}
                    className="cursor-pointer p-3 text-sm space-y-1.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-medium block truncate">{cp.description}</span>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span>
                            {cp.installments} {cp.installments === 1 ? 'cuota' : 'cuotas'} ·{' '}
                            {cp.purchase_date}
                          </span>
                          {cp.category ? (
                            <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                              {cp.category.name}
                            </Badge>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-semibold tabular-nums mr-1">
                          {formatCurrency(Number(cp.total_amount))}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleOpenEditPurchase(cp)
                          }}
                          aria-label={`Editar compra ${cp.description}`}
                          title="Editar compra"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            setPurchaseToDelete(cp)
                          }}
                          aria-label={`Eliminar compra ${cp.description}`}
                          title="Eliminar compra"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Lista resumida de cuotas */}
                    {cp.installments_list && cp.installments_list.length > 0 && (
                      <div className="pt-1.5 flex flex-wrap gap-1.5">
                        {cp.installments_list.map((inst) => (
                          <Badge
                            key={inst.id}
                            variant={inst.paid ? 'secondary' : 'outline'}
                            className="text-[10px]"
                          >
                            Cuota {inst.installment_number}: {formatCurrency(Number(inst.amount))}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="flex-row justify-between sm:justify-between">
            {viewCardId ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const card = cards.find((c) => c.id === viewCardId)
                  if (card) handleOpenCreatePurchase(card)
                }}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Nueva compra
              </Button>
            ) : (
              <span />
            )}
            <Button variant="outline" onClick={() => setViewCardId(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmación Eliminar Compra */}
      <AlertDialog
        open={Boolean(purchaseToDelete)}
        onOpenChange={(open) => !open && setPurchaseToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar compra de la tarjeta?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará la compra <strong>{purchaseToDelete?.description}</strong> por{' '}
              <strong>
                {purchaseToDelete ? formatCurrency(Number(purchaseToDelete.total_amount)) : ''}
              </strong>{' '}
              junto con sus cuotas proyectadas, y se descontará ese valor de la deuda actual de la
              tarjeta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePurchaseMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeletePurchase}
              disabled={deletePurchaseMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletePurchaseMutation.isPending ? 'Eliminando...' : 'Eliminar compra'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
