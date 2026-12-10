import {
  addDays,
  addMonths,
  addWeeks,
  format,
  parseISO,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  RefreshCw,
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
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useGoogleCalendarConnection,
  useResetAndResyncAssignment,
  useSyncAssignment,
  useUserCalendarSyncs,
} from '@/features/google-calendar/hooks/use-gcal'
import type { AssignmentWithReminders } from './api/assignments-api'
import { AssignmentDialog } from './components/assignment-dialog'
import {
  useAssignments,
  useDeleteAllAssignments,
  useDeleteAssignment,
} from './hooks/use-assignments'

type CalendarViewMode = 'month' | 'week' | 'day'

const STATUS_BADGE: Record<
  string,
  { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
  pending: { label: 'Pendiente', variant: 'secondary' },
  confirmed: { label: 'Confirmada', variant: 'outline' },
  completed: { label: 'Completada', variant: 'default' },
  cancelled: { label: 'Cancelada', variant: 'destructive' },
}

export function AgendaPage() {
  const { user } = useAuth()
  const [currentDate, setCurrentDate] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [assignmentToEdit, setAssignmentToEdit] = useState<AssignmentWithReminders | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false)
  const [syncingId, setSyncingId] = useState<string | null>(null)

  const { data: assignments = [], isLoading, error } = useAssignments()
  const { data: gcalConnection } = useGoogleCalendarConnection(user?.id)
  const { data: gcalSyncs = [] } = useUserCalendarSyncs(user?.id)

  const deleteMutation = useDeleteAssignment()
  const deleteAllMutation = useDeleteAllAssignments()
  const syncMutation = useSyncAssignment()
  const resetAndResyncMutation = useResetAndResyncAssignment()

  const handlePrev = () => {
    if (viewMode === 'month') setCurrentDate((d) => subMonths(d, 1))
    else if (viewMode === 'week') setCurrentDate((d) => subWeeks(d, 1))
    else setCurrentDate((d) => subDays(d, 1))
  }

  const handleNext = () => {
    if (viewMode === 'month') setCurrentDate((d) => addMonths(d, 1))
    else if (viewMode === 'week') setCurrentDate((d) => addWeeks(d, 1))
    else setCurrentDate((d) => addDays(d, 1))
  }

  const handleToday = () => setCurrentDate(new Date())

  const handleOpenCreate = () => {
    setAssignmentToEdit(null)
    setDialogOpen(true)
  }

  const handleOpenEdit = (assignment: AssignmentWithReminders) => {
    setAssignmentToEdit(assignment)
    setDialogOpen(true)
  }

  const handleResetAndResync = async (assignmentId: string) => {
    setSyncingId(assignmentId)
    try {
      await resetAndResyncMutation.mutateAsync(assignmentId)
      toast.success('Evento recreado y sincronizado exitosamente con Google Calendar.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo re-sincronizar el evento.')
    } finally {
      setSyncingId(null)
    }
  }

  const handleSyncToGoogle = async (assignmentId: string) => {
    if (!gcalConnection || !gcalConnection.is_active) {
      toast.info('Conecta tu cuenta de Google Calendar en Configuración para sincronizar eventos.')
      return
    }

    setSyncingId(assignmentId)
    try {
      await syncMutation.mutateAsync(assignmentId)
      toast.success('Evento sincronizado exitosamente con Google Calendar con recordatorios configurados.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al sincronizar con Google Calendar.'
      const hasExistingSync = gcalSyncs.some((s) => s.assignment_id === assignmentId)
      if (hasExistingSync) {
        toast.error(message, {
          action: {
            label: 'Reintentar desde cero',
            onClick: () => {
              void handleResetAndResync(assignmentId)
            },
          },
        })
      } else {
        toast.error(message)
      }
    } finally {
      setSyncingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return
    try {
      await deleteMutation.mutateAsync(deleteTargetId)
      toast.success('Asignación eliminada.')
      setDeleteTargetId(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo eliminar la asignación.')
    }
  }

  const handleConfirmDeleteAll = async () => {
    if (assignments.length === 0) return
    try {
      await deleteAllMutation.mutateAsync(assignments.map((a) => a.id))
      toast.success('Todas las asignaciones fueron eliminadas.')
      setDeleteAllDialogOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudieron eliminar las asignaciones.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mi agenda personal"
        description="Planifica tus actividades, asignaciones y eventos diarios con recordatorios automáticos."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {assignments.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={deleteAllMutation.isPending}
                onClick={() => setDeleteAllDialogOpen(true)}
              >
                <Trash2 className="mr-1.5 size-4" />
                Borrar todas
              </Button>
            )}
            <Button onClick={handleOpenCreate} size="sm">
              <Plus className="mr-1.5 size-4" />
              Nueva asignación
            </Button>
          </div>
        }
      />

      {/* Controles de vista y navegación temporal */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleToday}>
            Hoy
          </Button>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={handlePrev} aria-label="Anterior">
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleNext} aria-label="Siguiente">
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <span className="text-sm font-semibold capitalize text-foreground">
            {format(currentDate, viewMode === 'month' ? 'MMMM yyyy' : "d 'de' MMMM, yyyy", {
              locale: es,
            })}
          </span>
        </div>

        <Tabs
          value={viewMode}
          onValueChange={(v) => setViewMode(v as CalendarViewMode)}
          className="w-auto"
        >
          <TabsList className="grid grid-cols-3">
            <TabsTrigger value="month" className="text-xs">
              Mes
            </TabsTrigger>
            <TabsTrigger value="week" className="text-xs">
              Semana
            </TabsTrigger>
            <TabsTrigger value="day" className="text-xs">
              Día
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Estados de carga y error */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          icon={CalendarIcon}
          title="Error al cargar la agenda"
          description={
            error instanceof Error ? error.message : 'No se pudo conectar a la base de datos.'
          }
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          title="Sin asignaciones registradas"
          description="Aún no tienes actividades en tu agenda. Comienza creando tu primera asignación."
          action={
            <Button onClick={handleOpenCreate} size="sm">
              <Plus className="mr-1.5 size-4" />
              Crear asignación
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Vista Semanal / Lista de Asignaciones */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {assignments.map((item) => {
              const itemDate = parseISO(item.start_at)
              const badge = STATUS_BADGE[item.status] ?? { label: item.status, variant: 'outline' }

              return (
                <Card
                  key={item.id}
                  className="cursor-pointer transition-shadow hover:shadow-md"
                  onClick={() => handleOpenEdit(item)}
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground line-clamp-1">
                        {item.title}
                      </h3>
                      <Badge variant={badge.variant} className="text-[10px] shrink-0">
                        {badge.label}
                      </Badge>
                    </div>

                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Clock className="size-3.5 text-primary" />
                        <span>
                          {format(itemDate, 'EEE d MMM · HH:mm', { locale: es })}
                          {item.end_at ? ` - ${format(parseISO(item.end_at), 'HH:mm')}` : ''}
                        </span>
                      </div>

                      {item.location ? (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-muted-foreground" />
                          <span className="truncate">{item.location}</span>
                        </div>
                      ) : null}
                    </div>

                    {item.description ? (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                    ) : null}

                    <div className="flex items-center justify-between border-t border-border pt-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                          {item.scope === 'organization' ? 'Organización' : 'Personal'}
                        </span>
                        {gcalSyncs.some((s) => s.assignment_id === item.id && s.status === 'synced') && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 text-emerald-600 border-emerald-500/30">
                            En Google Calendar
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {gcalConnection?.is_active && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-primary"
                            title="Sincronizar a Google Calendar"
                            aria-label="Sincronizar a Google Calendar"
                            disabled={syncingId === item.id}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleSyncToGoogle(item.id)
                            }}
                          >
                            <RefreshCw
                              className={`size-3.5 ${syncingId === item.id ? 'animate-spin' : ''}`}
                            />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDeleteTargetId(item.id)
                          }}
                          aria-label="Eliminar asignación"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal para Crear / Editar asignaciones */}
      <AssignmentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        assignmentToEdit={assignmentToEdit}
        initialDate={currentDate}
      />

      {/* Diálogo de Confirmación de Eliminación */}
      <AlertDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(o) => !o && setDeleteTargetId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar asignación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la actividad de tu agenda personal. Esta operación no se puede
              deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Diálogo de Confirmación para Borrar Todas */}
      <AlertDialog open={deleteAllDialogOpen} onOpenChange={setDeleteAllDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Borrar todas las asignaciones?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará las {assignments.length} asignaciones de tu agenda junto con sus
              recordatorios. Esta operación no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteAllMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteAll}
              disabled={deleteAllMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteAllMutation.isPending ? 'Eliminando...' : 'Eliminar todas'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
