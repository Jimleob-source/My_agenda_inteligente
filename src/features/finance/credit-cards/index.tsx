import { CreditCard as CreditCardIcon, Plus, Receipt, ShieldCheck, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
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
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useCreateCardPurchase,
  useCreateCreditCard,
  useCreditCardPurchases,
  useUserCreditCards,
} from '../hooks/use-debts-cards'
import type { CreditCard } from '../api/debts-cards-api'

export function FinanceCreditCardsPage() {
  const { user } = useAuth()
  const { data: cards = [], isLoading } = useUserCreditCards(user?.id)
  const createCardMutation = useCreateCreditCard()
  const createPurchaseMutation = useCreateCardPurchase()

  // Modal Crear Tarjeta
  const [isCardOpen, setIsCardOpen] = useState(false)
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('')
  const [lastFour, setLastFour] = useState('')
  const [creditLimit, setCreditLimit] = useState('')
  const [cutoffDay, setCutoffDay] = useState('18')
  const [paymentDay, setPaymentDay] = useState('5')

  // Modal Nueva Compra
  const [isPurchaseOpen, setIsPurchaseOpen] = useState(false)
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null)
  const [description, setDescription] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [installments, setInstallments] = useState('1')
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0])

  // Modal Ver Cuotas/Compras
  const [viewCardId, setViewCardId] = useState<string | null>(null)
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

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!name.trim()) {
      toast.error('El nombre de la tarjeta es requerido')
      return
    }

    try {
      await createCardMutation.mutateAsync({
        user_id: user.id,
        name: name.trim(),
        institution: institution.trim() || null,
        last_four: lastFour.trim() ? lastFour.trim().slice(-4) : null,
        credit_limit: creditLimit ? Number(creditLimit) : null,
        current_balance: 0,
        cutoff_day: cutoffDay ? Number(cutoffDay) : null,
        payment_day: paymentDay ? Number(paymentDay) : null,
        active: true,
      })

      toast.success('Tarjeta de crédito agregada')
      setName('')
      setInstitution('')
      setLastFour('')
      setCreditLimit('')
      setIsCardOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar tarjeta'
      toast.error(msg)
    }
  }

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedCard) return
    const amt = Number(totalAmount)
    if (isNaN(amt) || amt <= 0) {
      toast.error('Ingresa un monto válido para la compra')
      return
    }

    try {
      await createPurchaseMutation.mutateAsync({
        purchase: {
          user_id: user.id,
          card_id: selectedCard.id,
          description: description.trim() || 'Compra con tarjeta',
          total_amount: amt,
          installments: Number(installments) || 1,
          purchase_date: purchaseDate,
        },
        currentCardBalance: Number(selectedCard.current_balance),
      })

      toast.success('Compra y cuotas proyectadas registradas con éxito')
      setDescription('')
      setTotalAmount('')
      setInstallments('1')
      setIsPurchaseOpen(false)
      setSelectedCard(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar compra'
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tarjetas de crédito"
        description="Líneas de crédito rotativo, compras diferidas en cuotas, cupos y fechas de corte."
        actions={
          <Button onClick={() => setIsCardOpen(true)}>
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
            <Button onClick={() => setIsCardOpen(true)}>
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
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold flex items-center gap-1.5">
                        {c.name}
                        {c.last_four && (
                          <span className="text-xs font-mono text-muted-foreground">
                            (•••• {c.last_four})
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {c.institution || 'Entidad no especificada'}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">{usagePct}% cupo</Badge>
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
                      onClick={() => {
                        setSelectedCard(c)
                        setIsPurchaseOpen(true)
                      }}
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

      {/* Modal Crear Tarjeta */}
      <Dialog open={isCardOpen} onOpenChange={setIsCardOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreateCard}>
            <DialogHeader>
              <DialogTitle>Nueva tarjeta de crédito</DialogTitle>
              <DialogDescription>
                Registra tu tarjeta para calcular cupos y proyección de cuotas.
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

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Cupo de crédito total (COP)
                </label>
                <Input
                  type="number"
                  step="any"
                  className="mt-1"
                  placeholder="0"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Día de corte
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
                    Día límite de pago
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
              <Button type="button" variant="outline" onClick={() => setIsCardOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createCardMutation.isPending}>
                {createCardMutation.isPending ? 'Guardando...' : 'Crear tarjeta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Registrar Compra Diferida */}
      <Dialog open={isPurchaseOpen} onOpenChange={setIsPurchaseOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreatePurchase}>
            <DialogHeader>
              <DialogTitle>Registrar compra con tarjeta</DialogTitle>
              <DialogDescription>
                Compra con {selectedCard?.name}. Se generarán las cuotas mensuales automáticamente.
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
                  <Input
                    type="number"
                    step="any"
                    className="mt-1 text-base font-semibold"
                    placeholder="0"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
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
              <Button type="button" variant="outline" onClick={() => setIsPurchaseOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createPurchaseMutation.isPending}>
                {createPurchaseMutation.isPending ? 'Guardando...' : 'Registrar compra'}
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
              Detalle de compras efectuadas con este plástico y sus cuotas.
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
                  <div key={cp.id} className="p-3 text-sm space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{cp.description}</span>
                      <span className="font-semibold">
                        {formatCurrency(Number(cp.total_amount))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {cp.installments} {cp.installments === 1 ? 'cuota' : 'cuotas'}
                      </span>
                      <span>{cp.purchase_date}</span>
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

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewCardId(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
