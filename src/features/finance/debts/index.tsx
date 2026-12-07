import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { CheckCircle2, DollarSign, History, Landmark, Plus } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useCreateDebt,
  useDebtPayments,
  useRecordDebtPayment,
  useUserDebts,
} from '../hooks/use-debts-cards'
import type { Debt } from '../api/debts-cards-api'

export function FinanceDebtsPage() {
  const { user } = useAuth()
  const { data: debts = [], isLoading } = useUserDebts(user?.id)
  const createDebtMutation = useCreateDebt()
  const recordPaymentMutation = useRecordDebtPayment()

  // Modal Crear Deuda
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('')
  const [debtType, setDebtType] = useState('loan')
  const [originalAmount, setOriginalAmount] = useState('')
  const [currentBalance, setCurrentBalance] = useState('')
  const [interestRate, setInterestRate] = useState('')
  const [monthlyPayment, setMonthlyPayment] = useState('')
  const [totalInstallments, setTotalInstallments] = useState('')
  const [paymentDay, setPaymentDay] = useState('15')

  // Modal Registrar Pago
  const [isPayOpen, setIsPayOpen] = useState(false)
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [principalAmount, setPrincipalAmount] = useState('')
  const [interestAmount, setInterestAmount] = useState('')
  const [paymentReference, setPaymentReference] = useState('')

  // Modal Historial de Pagos
  const [historyDebtId, setHistoryDebtId] = useState<string | null>(null)
  const { data: paymentsHistory = [], isLoading: isLoadingHistory } = useDebtPayments(historyDebtId)

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const totalCurrentDebt = debts
    .filter((d) => d.active)
    .reduce((acc, d) => acc + Number(d.current_balance || 0), 0)

  const totalMonthlyCommitment = debts
    .filter((d) => d.active)
    .reduce((acc, d) => acc + Number(d.monthly_payment || 0), 0)

  const handleCreateDebt = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!name.trim()) {
      toast.error('El nombre de la obligación es requerido')
      return
    }

    const orig = Number(originalAmount)
    if (isNaN(orig) || orig <= 0) {
      toast.error('Ingresa un monto inicial válido')
      return
    }

    const curr = currentBalance ? Number(currentBalance) : orig

    try {
      await createDebtMutation.mutateAsync({
        user_id: user.id,
        name: name.trim(),
        institution: institution.trim() || null,
        debt_type: debtType,
        original_amount: orig,
        current_balance: curr,
        interest_rate: interestRate ? Number(interestRate) : null,
        monthly_payment: monthlyPayment ? Number(monthlyPayment) : null,
        total_installments: totalInstallments ? Number(totalInstallments) : null,
        remaining_installments: totalInstallments ? Number(totalInstallments) : null,
        payment_day: paymentDay ? Number(paymentDay) : null,
        active: curr > 0,
      })

      toast.success('Deuda registrada exitosamente')
      setName('')
      setInstitution('')
      setOriginalAmount('')
      setCurrentBalance('')
      setInterestRate('')
      setMonthlyPayment('')
      setTotalInstallments('')
      setIsCreateOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar deuda'
      toast.error(msg)
    }
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedDebt) return

    const amount = Number(payAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Ingresa un monto de abono válido')
      return
    }

    try {
      await recordPaymentMutation.mutateAsync({
        payment: {
          user_id: user.id,
          debt_id: selectedDebt.id,
          amount,
          principal_amount: principalAmount ? Number(principalAmount) : amount,
          interest_amount: interestAmount ? Number(interestAmount) : 0,
          reference: paymentReference.trim() || null,
          paid_at: new Date().toISOString(),
        },
        currentBalance: Number(selectedDebt.current_balance),
        remainingInstallments: selectedDebt.remaining_installments,
      })

      toast.success('Abono a deuda registrado correctamente')
      setPayAmount('')
      setPrincipalAmount('')
      setInterestAmount('')
      setPaymentReference('')
      setIsPayOpen(false)
      setSelectedDebt(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar abono'
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deudas y préstamos"
        description="Seguimiento de pasivos, créditos bancarios, cuotas y amortizaciones."
        actions={
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva deuda
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Deuda total pendiente
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-40" />
            ) : (
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {formatCurrency(totalCurrentDebt)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Saldo de capital restante</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Compromiso mensual cuotas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalMonthlyCommitment)}</div>
            <p className="text-xs text-muted-foreground mt-1">Suma de cuotas periódicas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Créditos activos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{debts.filter((d) => d.active).length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {debts.filter((d) => !d.active).length} créditos saldados
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grid de Deudas */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
      ) : debts.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="No tienes deudas ni préstamos registrados"
          description="Registra créditos hipotecarios, de libre inversión, vehiculares o préstamos personales."
          action={
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Registrar deuda
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {debts.map((d) => {
            const original = Number(d.original_amount || 1)
            const current = Number(d.current_balance || 0)
            const paid = Math.max(0, original - current)
            const pct = Math.min(100, Math.round((paid / original) * 100))

            return (
              <Card
                key={d.id}
                className="relative overflow-hidden transition-shadow hover:shadow-md"
              >
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 ${
                    d.active ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold">{d.name}</CardTitle>
                      <CardDescription className="text-xs">
                        {d.institution || 'Entidad no especificada'} ·{' '}
                        <span className="capitalize">{d.debt_type}</span>
                      </CardDescription>
                    </div>
                    {d.active ? (
                      <Badge variant="outline" className="border-amber-500/40 text-amber-600">
                        {d.remaining_installments ? `${d.remaining_installments} cuotas` : 'Activa'}
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0">
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        Saldada
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        Saldo: {formatCurrency(current)}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        de {formatCurrency(original)}
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                      <span>{pct}% amortizado</span>
                      {d.monthly_payment && (
                        <span>Cuota: {formatCurrency(Number(d.monthly_payment))}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setHistoryDebtId(d.id)}
                    >
                      <History className="mr-1.5 h-3.5 w-3.5" />
                      Historial
                    </Button>
                    {d.active && (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedDebt(d)
                          setPayAmount(String(d.monthly_payment || ''))
                          setIsPayOpen(true)
                        }}
                      >
                        <DollarSign className="mr-1.5 h-3.5 w-3.5" />
                        Abonar
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Crear Deuda */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreateDebt}>
            <DialogHeader>
              <DialogTitle>Nueva deuda o préstamo</DialogTitle>
              <DialogDescription>
                Registra los términos del crédito para llevar el plan de amortización.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Concepto / Nombre
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Crédito de auto, Préstamo familiar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Entidad / Acreedor
                  </label>
                  <Input
                    className="mt-1"
                    placeholder="Ej. Banco de Bogotá"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Tipo de deuda
                  </label>
                  <Select value={debtType} onValueChange={setDebtType}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="loan">Préstamo personal</SelectItem>
                      <SelectItem value="mortgage">Hipotecario</SelectItem>
                      <SelectItem value="auto">Vehicular</SelectItem>
                      <SelectItem value="education">Educativo</SelectItem>
                      <SelectItem value="other">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Monto original
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1"
                    placeholder="0"
                    value={originalAmount}
                    onChange={(e) => setOriginalAmount(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Saldo actual
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1"
                    placeholder="Igual al monto inicial"
                    value={currentBalance}
                    onChange={(e) => setCurrentBalance(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Cuota mensual
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1"
                    placeholder="0"
                    value={monthlyPayment}
                    onChange={(e) => setMonthlyPayment(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Total cuotas
                  </label>
                  <Input
                    type="number"
                    className="mt-1"
                    placeholder="36"
                    value={totalInstallments}
                    onChange={(e) => setTotalInstallments(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Día de pago
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    className="mt-1"
                    placeholder="15"
                    value={paymentDay}
                    onChange={(e) => setPaymentDay(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createDebtMutation.isPending}>
                {createDebtMutation.isPending ? 'Guardando...' : 'Crear deuda'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Abonar a Deuda */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleRecordPayment}>
            <DialogHeader>
              <DialogTitle>Registrar abono a deuda</DialogTitle>
              <DialogDescription>
                Abono para {selectedDebt?.name}. Se descontará automáticamente del saldo de capital.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Monto total del abono (COP)
                </label>
                <Input
                  type="number"
                  step="any"
                  autoFocus
                  className="mt-1 text-lg font-semibold"
                  placeholder="0"
                  value={payAmount}
                  onChange={(e) => {
                    setPayAmount(e.target.value)
                    setPrincipalAmount(e.target.value)
                  }}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Abono a capital
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1"
                    placeholder="0"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Intereses
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1"
                    placeholder="0"
                    value={interestAmount}
                    onChange={(e) => setInterestAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Referencia / N° comprobante
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. REC-982347"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsPayOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={recordPaymentMutation.isPending}>
                {recordPaymentMutation.isPending ? 'Registrando...' : 'Confirmar abono'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Historial de Pagos */}
      <Dialog
        open={Boolean(historyDebtId)}
        onOpenChange={(open) => !open && setHistoryDebtId(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Historial de abonos</DialogTitle>
            <DialogDescription>
              Comprobantes y pagos registrados para esta obligación.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            {isLoadingHistory ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : paymentsHistory.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Aún no hay abonos registrados para esta deuda.
              </p>
            ) : (
              <div className="divide-y rounded-lg border max-h-80 overflow-y-auto">
                {paymentsHistory.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 text-sm">
                    <div>
                      <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(Number(p.amount))}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {p.reference ? `Ref: ${p.reference} · ` : ''}
                        Capital: {formatCurrency(Number(p.principal_amount || p.amount))}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(p.paid_at), 'dd MMM yyyy', { locale: es })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryDebtId(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
