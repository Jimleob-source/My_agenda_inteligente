import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar, CheckCircle2, Plus, Target } from 'lucide-react'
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
  useCreateSavingsGoal,
  useUpdateSavingsGoal,
  useUserSavingsGoals,
} from '../hooks/use-finance'

export function FinanceSavingsPage() {
  const { user } = useAuth()
  const { data: goals = [], isLoading } = useUserSavingsGoals(user?.id)
  const createGoalMutation = useCreateSavingsGoal()
  const updateGoalMutation = useUpdateSavingsGoal()

  // Modal nueva meta
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [currentAmount, setCurrentAmount] = useState('')
  const [targetDate, setTargetDate] = useState('')

  // Modal abonar a meta
  const [isDepositOpen, setIsDepositOpen] = useState(false)
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [depositAmount, setDepositAmount] = useState('')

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
      toast.error('El nombre de la meta es requerido')
      return
    }
    const target = Number(targetAmount)
    if (isNaN(target) || target <= 0) {
      toast.error('Ingresa una meta de ahorro válida')
      return
    }

    try {
      await createGoalMutation.mutateAsync({
        user_id: user.id,
        name: name.trim(),
        target_amount: target,
        current_amount: Number(currentAmount) || 0,
        target_date: targetDate || null,
        active: true,
      })

      toast.success('Meta de ahorro creada con éxito')
      setName('')
      setTargetAmount('')
      setCurrentAmount('')
      setTargetDate('')
      setIsCreateOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear la meta de ahorro'
      toast.error(msg)
    }
  }

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGoalId) return
    const goal = goals.find((g) => g.id === selectedGoalId)
    if (!goal) return

    const addVal = Number(depositAmount)
    if (isNaN(addVal) || addVal <= 0) {
      toast.error('Ingresa un monto válido para aportar')
      return
    }

    const newAmount = Number(goal.current_amount || 0) + addVal

    try {
      await updateGoalMutation.mutateAsync({
        id: selectedGoalId,
        updates: {
          current_amount: newAmount,
        },
      })

      const isCompleted = newAmount >= Number(goal.target_amount)
      toast.success(
        isCompleted
          ? '¡Felicidades! Has completado tu meta de ahorro 🎉'
          : 'Aporte registrado correctamente',
      )
      setDepositAmount('')
      setIsDepositOpen(false)
      setSelectedGoalId(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar el aporte'
      toast.error(msg)
    }
  }

  const totalSaved = goals.reduce((acc, g) => acc + Number(g.current_amount || 0), 0)
  const totalTarget = goals.reduce((acc, g) => acc + Number(g.target_amount || 0), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Metas de ahorro"
        description="Planifica tus objetivos de mediano y largo plazo y monitorea tu progreso."
        actions={
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva meta
          </Button>
        }
      />

      {/* Resumen de Objetivos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total acumulado ahorrado
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-36" />
            ) : (
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalSaved)}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              En {goals.length} {goals.length === 1 ? 'meta activa' : 'metas activas'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Meta global objetivo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalTarget)}</div>
            <p className="text-xs text-muted-foreground mt-1">Suma de todos tus objetivos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Progreso global
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalTarget > 0
                ? `${Math.min(100, Math.round((totalSaved / totalTarget) * 100))}%`
                : '0%'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCurrency(Math.max(0, totalTarget - totalSaved))} restantes
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grid de Metas */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No tienes metas de ahorro definidas"
          description="Establece objetivos como un fondo de emergencia, viajes, o compra de vivienda."
          action={
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Crear primera meta
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => {
            const current = Number(g.current_amount || 0)
            const target = Number(g.target_amount || 1)
            const pct = Math.min(100, Math.round((current / target) * 100))
            const isFinished = current >= target

            return (
              <Card
                key={g.id}
                className="relative overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500" />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold">{g.name}</CardTitle>
                      {g.target_date && (
                        <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                          <Calendar className="h-3.5 w-3.5" />
                          Meta:{' '}
                          {format(new Date(`${g.target_date}T00:00:00`), 'dd MMM yyyy', {
                            locale: es,
                          })}
                        </CardDescription>
                      )}
                    </div>
                    {isFinished ? (
                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0">
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        Completada
                      </Badge>
                    ) : (
                      <Badge variant="outline">{pct}%</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(current)}
                      </span>
                      <span className="text-muted-foreground">de {formatCurrency(target)}</span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted-foreground">
                      Faltan {formatCurrency(Math.max(0, target - current))}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedGoalId(g.id)
                        setIsDepositOpen(true)
                      }}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Aportar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Crear Meta */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Nueva meta de ahorro</DialogTitle>
              <DialogDescription>
                Define un objetivo específico con fecha límite y monto esperado.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Nombre de la meta
                </label>
                <Input
                  className="mt-1.5"
                  placeholder="Ej. Fondo de emergencias, Vacaciones Japón"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Monto objetivo (COP)
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1.5"
                    placeholder="0"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">
                    Monto inicial (COP)
                  </label>
                  <Input
                    type="number"
                    step="any"
                    className="mt-1.5"
                    placeholder="0"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Fecha estimada (opcional)
                </label>
                <Input
                  type="date"
                  className="mt-1.5"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createGoalMutation.isPending}>
                {createGoalMutation.isPending ? 'Guardando...' : 'Crear meta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Aportar */}
      <Dialog open={isDepositOpen} onOpenChange={setIsDepositOpen}>
        <DialogContent className="sm:max-w-sm">
          <form onSubmit={handleDeposit}>
            <DialogHeader>
              <DialogTitle>Aportar a meta</DialogTitle>
              <DialogDescription>Registra un aporte al ahorro acumulado.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Monto a ingresar (COP)
                </label>
                <Input
                  type="number"
                  step="any"
                  autoFocus
                  className="mt-1.5 text-lg font-semibold"
                  placeholder="0"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDepositOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updateGoalMutation.isPending}>
                {updateGoalMutation.isPending ? 'Registrando...' : 'Registrar aporte'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
