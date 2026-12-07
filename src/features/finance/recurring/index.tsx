import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar, CheckCircle2, Plus, Repeat } from 'lucide-react'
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
  useCreateRecurringObligation,
  useUpdateRecurringObligation,
  useUserRecurringObligations,
} from '../hooks/use-debts-cards'
import type { Database } from '@/lib/supabase/types'

type Frequency = Database['public']['Enums']['recurrence_frequency']

export function FinanceRecurringPage() {
  const { user } = useAuth()
  const { data: recurring = [], isLoading } = useUserRecurringObligations(user?.id)
  const createRecurringMutation = useCreateRecurringObligation()
  const updateRecurringMutation = useUpdateRecurringObligation()

  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [frequency, setFrequency] = useState<Frequency>('monthly')
  const [firstDueDate, setFirstDueDate] = useState(new Date().toISOString().split('T')[0])
  const [description, setDescription] = useState('')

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
      toast.error('El nombre del gasto recurrente es requerido')
      return
    }
    const amt = Number(amount)
    if (isNaN(amt) || amt <= 0) {
      toast.error('Ingresa un valor válido')
      return
    }

    try {
      await createRecurringMutation.mutateAsync({
        user_id: user.id,
        name: name.trim(),
        amount: amt,
        frequency,
        first_due_date: firstDueDate,
        next_due_date: firstDueDate,
        description: description.trim() || null,
        active: true,
        auto_generate: true,
      })

      toast.success('Gasto recurrente configurado exitosamente')
      setName('')
      setAmount('')
      setDescription('')
      setIsOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar'
      toast.error(msg)
    }
  }

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      await updateRecurringMutation.mutateAsync({
        id,
        updates: { active: !currentActive },
      })
      toast.success(currentActive ? 'Obligación pausada' : 'Obligación reactivada')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar'
      toast.error(msg)
    }
  }

  const totalMonthlyCommitment = recurring
    .filter((r) => r.active)
    .reduce((acc, r) => {
      const amt = Number(r.amount)
      switch (r.frequency) {
        case 'weekly':
          return acc + amt * 4.33
        case 'biweekly':
          return acc + amt * 2.16
        case 'monthly':
          return acc + amt
        case 'yearly':
          return acc + amt / 12
        default:
          return acc + amt
      }
    }, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gastos recurrentes"
        description="Automatización de compromisos periódicos (arriendo, servicios, suscripciones, cuotas fijas)."
        actions={
          <Button onClick={() => setIsOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo recurrente
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Costo mensual estimado
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-36" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(totalMonthlyCommitment)}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Equivalente mensual de reglas activas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Reglas configuradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recurring.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {recurring.filter((r) => r.active).length} activas ·{' '}
              {recurring.filter((r) => !r.active).length} pausadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Generación idempotente
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-start gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              Garantía contra duplicados: cada ciclo se genera con clave única de ocurrencia
              (`occurrence_key`).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grid de Reglas */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : recurring.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No tienes gastos recurrentes configurados"
          description="Crea reglas periódicas para que el sistema genere automáticamente tus pagos pendientes."
          action={
            <Button onClick={() => setIsOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Configurar primer gasto
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recurring.map((r) => (
            <Card
              key={r.id}
              className={`relative overflow-hidden transition-shadow hover:shadow-md ${
                !r.active ? 'opacity-70 bg-muted/20' : ''
              }`}
            >
              <div
                className={`absolute top-0 left-0 right-0 h-1.5 ${
                  r.active ? 'bg-primary' : 'bg-muted-foreground/30'
                }`}
              />
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold">{r.name}</CardTitle>
                    {r.description && (
                      <CardDescription className="text-xs mt-0.5 line-clamp-1">
                        {r.description}
                      </CardDescription>
                    )}
                  </div>
                  <Badge variant={r.active ? 'default' : 'secondary'} className="capitalize">
                    {r.frequency}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-2xl font-bold">{formatCurrency(Number(r.amount))}</p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Próximo vencimiento:{' '}
                    {format(new Date(`${r.next_due_date}T00:00:00`), 'dd MMM yyyy', { locale: es })}
                  </p>
                </div>

                <div className="pt-2 border-t flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {r.auto_generate ? 'Autogeneración activa' : 'Manual'}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleActive(r.id, r.active)}
                  >
                    {r.active ? 'Pausar regla' : 'Activar regla'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Crear Recurrente */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Nuevo gasto recurrente</DialogTitle>
              <DialogDescription>
                Define una periodicidad fija para que se generen tus compromisos.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Nombre del compromiso
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Suscripción Netflix, Cuota Gimnasio, Arriendo"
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
                    Frecuencia
                  </label>
                  <Select value={frequency} onValueChange={(v) => setFrequency(v as Frequency)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="biweekly">Quincenal</SelectItem>
                      <SelectItem value="monthly">Mensual</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Primer vencimiento
                </label>
                <Input
                  type="date"
                  className="mt-1"
                  value={firstDueDate}
                  onChange={(e) => setFirstDueDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Notas / Descripción (opcional)
                </label>
                <Input
                  className="mt-1"
                  placeholder="Ej. Débito automático en cuenta de ahorros"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createRecurringMutation.isPending}>
                {createRecurringMutation.isPending ? 'Guardando...' : 'Crear recurrente'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
