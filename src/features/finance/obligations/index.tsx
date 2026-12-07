import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { AlertCircle, Calendar, CheckCircle2, Clock, DollarSign, Plus, Receipt } from 'lucide-react'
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
import { useCreateObligation, usePayObligation, useUserObligations } from '../hooks/use-debts-cards'
import type { PaymentObligation } from '../api/debts-cards-api'

export function FinanceObligationsPage() {
  const { user } = useAuth()
  const { data: obligations = [], isLoading } = useUserObligations(user?.id)
  const createObligationMutation = useCreateObligation()
  const payObligationMutation = usePayObligation()

  // Filtros
  const [filterStatus, setFilterStatus] = useState<string>('all')

  // Modal Nueva Obligación
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')

  // Modal Registrar Pago
  const [isPayOpen, setIsPayOpen] = useState(false)
  const [selectedObligation, setSelectedObligation] = useState<PaymentObligation | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [payNotes, setPayNotes] = useState('')

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!name.trim()) {
      toast.error('El nombre del recibo u obligación es requerido')
      return
    }
    const val = Number(amount)
    if (isNaN(val) || val <= 0) {
      toast.error('Ingresa un monto válido')
      return
    }

    try {
      await createObligationMutation.mutateAsync({
        user_id: user.id,
        name: name.trim(),
        amount: val,
        paid_amount: 0,
        due_date: dueDate,
        status: 'pending',
        notes: notes.trim() || null,
      })

      toast.success('Obligación de pago registrada')
      setName('')
      setAmount('')
      setNotes('')
      setIsOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar obligación'
      toast.error(msg)
    }
  }

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedObligation) return
    const amt = Number(payAmount)
    if (isNaN(amt) || amt <= 0) {
      toast.error('Ingresa un monto de pago válido')
      return
    }

    try {
      await payObligationMutation.mutateAsync({
        payment: {
          user_id: user.id,
          obligation_id: selectedObligation.id,
          amount: amt,
          payment_date: paymentDate,
          notes: payNotes.trim() || null,
        },
        obligation: selectedObligation,
      })

      toast.success('Pago de obligación registrado exitosamente')
      setPayAmount('')
      setPayNotes('')
      setIsPayOpen(false)
      setSelectedObligation(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar pago'
      toast.error(msg)
    }
  }

  const filteredObligations = obligations.filter((o) => {
    if (filterStatus === 'all') return true
    return o.status === filterStatus
  })

  const totalPending = obligations
    .filter((o) => o.status !== 'paid')
    .reduce((acc, o) => acc + (Number(o.amount) - Number(o.paid_amount)), 0)

  const pendingCount = obligations.filter((o) => o.status === 'pending').length

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            Pagada
          </Badge>
        )
      case 'partial':
        return (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-0">
            <Clock className="mr-1 h-3 w-3" />
            Abono parcial
          </Badge>
        )
      case 'overdue':
        return (
          <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-0">
            <AlertCircle className="mr-1 h-3 w-3" />
            Vencida
          </Badge>
        )
      default:
        return (
          <Badge variant="outline">
            <Clock className="mr-1 h-3 w-3" />
            Pendiente
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Obligaciones y facturas"
        description="Gestión de recibos públicos, cánones de arrendamiento, facturas y pagos pendientes."
        actions={
          <Button onClick={() => setIsOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva obligación
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total por pagar
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-36" />
            ) : (
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {formatCurrency(totalPending)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Saldo pendiente de obligaciones activas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Facturas pendientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Recibos por liquidar</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Filtrar estado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las obligaciones</SelectItem>
                <SelectItem value="pending">Pendientes</SelectItem>
                <SelectItem value="partial">Con abono parcial</SelectItem>
                <SelectItem value="paid">Pagadas</SelectItem>
                <SelectItem value="overdue">Vencidas</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Obligaciones */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : filteredObligations.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No hay obligaciones registradas con este filtro"
          description="Agrega servicios públicos, arriendos, suscripciones o facturas de proveedores."
          action={
            <Button onClick={() => setIsOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Crear obligación
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredObligations.map((o) => {
            const amountVal = Number(o.amount)
            const paidVal = Number(o.paid_amount || 0)
            const remaining = Math.max(0, amountVal - paidVal)
            const isFinished = o.status === 'paid'

            return (
              <div
                key={o.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border bg-card p-4 transition-shadow hover:shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-base">{o.name}</h4>
                    {getStatusBadge(o.status)}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Vence:{' '}
                      {format(new Date(`${o.due_date}T00:00:00`), 'dd MMM yyyy', {
                        locale: es,
                      })}
                    </span>
                    {o.notes && <span>· {o.notes}</span>}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="text-right">
                    <p className="text-base font-bold">{formatCurrency(amountVal)}</p>
                    {paidVal > 0 && !isFinished && (
                      <p className="text-xs text-muted-foreground">
                        Resta {formatCurrency(remaining)}
                      </p>
                    )}
                  </div>

                  {!isFinished && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedObligation(o)
                        setPayAmount(String(remaining))
                        setIsPayOpen(true)
                      }}
                    >
                      <DollarSign className="mr-1.5 h-3.5 w-3.5" />
                      Pagar
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Nueva Obligación */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Nueva obligación de pago</DialogTitle>
              <DialogDescription>Registra un recibo o cuenta por pagar puntual.</DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Concepto / Nombre
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Recibo de energía EPM, Canon de arriendo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Monto (COP)
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1 font-semibold"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Fecha de vencimiento
                  </label>
                  <Input
                    type="date"
                    className="mt-1"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Notas adicionales (opcional)
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Referencia de pago 10293847"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createObligationMutation.isPending}>
                {createObligationMutation.isPending ? 'Guardando...' : 'Crear obligación'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Pagar Obligación */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handlePay}>
            <DialogHeader>
              <DialogTitle>Registrar pago de obligación</DialogTitle>
              <DialogDescription>Liquidación de {selectedObligation?.name}.</DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Monto a pagar (COP)
                </label>
                <Input
                  type="number"
                  step="any"
                  autoFocus
                  className="mt-1 text-lg font-semibold"
                  placeholder="0"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Fecha de pago
                </label>
                <Input
                  type="date"
                  className="mt-1"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Notas de comprobante (opcional)
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Transferencia Nequi M-84920"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsPayOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={payObligationMutation.isPending}>
                {payObligationMutation.isPending ? 'Registrando...' : 'Confirmar pago'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
