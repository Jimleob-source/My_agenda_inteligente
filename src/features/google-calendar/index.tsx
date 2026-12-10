import {
  Bell,
  CalendarCheck,
  CalendarSync,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Unlink,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAssignments } from '@/features/agenda/hooks/use-assignments'
import {
  useConnectGoogleCalendar,
  useDisconnectGoogleCalendar,
  useExchangeOAuthCode,
  useGoogleCalendarConnection,
  useResetAndResyncAssignment,
  useSyncAssignment,
  useUserCalendarSyncs,
} from './hooks/use-gcal'

export function GoogleCalendarPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()

  const { data: connection, isLoading: loadingConn } = useGoogleCalendarConnection(user?.id)
  const { data: syncs = [], isLoading: loadingSyncs } = useUserCalendarSyncs(user?.id)
  const { data: assignments = [], isLoading: loadingAssignments } = useAssignments()

  const connectMutation = useConnectGoogleCalendar()
  const exchangeMutation = useExchangeOAuthCode()
  const disconnectMutation = useDisconnectGoogleCalendar()
  const syncMutation = useSyncAssignment()
  const resetAndResyncMutation = useResetAndResyncAssignment()

  const [isSyncingAll, setIsSyncingAll] = useState(false)
  const [resyncingId, setResyncingId] = useState<string | null>(null)
  const handledCodeRef = useRef<string | null>(null)

  const assignmentTitleMap = new Map(assignments.map((a) => [a.id, a.title]))

  const handleResetAndResync = async (assignmentId: string) => {
    setResyncingId(assignmentId)
    try {
      await resetAndResyncMutation.mutateAsync(assignmentId)
      toast.success('Evento re-sincronizado correctamente desde cero con Google Calendar.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo re-sincronizar el evento.')
    } finally {
      setResyncingId(null)
    }
  }

  // Manejar callback OAuth en caso de redirección con ?code=
  useEffect(() => {
    const code = searchParams.get('code')
    if (code && handledCodeRef.current !== code) {
      handledCodeRef.current = code

      // Limpiar de la URL
      const newUrl = window.location.pathname
      window.history.replaceState({}, '', newUrl)

      toast.loading('Vinculando cuenta de Google Calendar...', { id: 'oauth-exchange' })
      exchangeMutation
        .mutateAsync(code)
        .then(() => {
          toast.success('Cuenta de Google Calendar conectada con éxito.', { id: 'oauth-exchange' })
        })
        .catch((err) => {
          toast.error(
            err instanceof Error ? err.message : 'Error al vincular con Google Calendar.',
            { id: 'oauth-exchange' },
          )
        })
    }
  }, [searchParams, exchangeMutation])

  const handleConnect = async () => {
    try {
      await connectMutation.mutateAsync()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar el flujo de autenticación con Google.',
      )
    }
  }

  const handleDisconnect = async () => {
    if (!connection) return
    try {
      await disconnectMutation.mutateAsync(connection.id)
      toast.success('Cuenta de Google Calendar desconectada.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo desconectar la cuenta.')
    }
  }

  const handleSyncAllAssignments = async () => {
    if (!connection || !connection.is_active) {
      toast.error('Debes conectar una cuenta de Google Calendar primero.')
      return
    }

    if (assignments.length === 0) {
      toast.info('No tienes asignaciones registradas para sincronizar.')
      return
    }

    setIsSyncingAll(true)
    let successCount = 0
    let errorCount = 0

    for (const asg of assignments) {
      try {
        await syncMutation.mutateAsync(asg.id)
        successCount++
      } catch (err) {
        console.error('Error sincronizando asignación:', asg.id, err)
        errorCount++
      }
    }

    setIsSyncingAll(false)
    if (errorCount === 0) {
      toast.success(`¡${successCount} asignaciones sincronizadas exitosamente con Google Calendar!`)
    } else {
      toast.warning(
        `Se sincronizaron ${successCount} asignaciones (${errorCount} tuvieron problemas).`,
      )
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Google Calendar"
        description="Conecta tu cuenta de Google mediante OAuth 2.0 para sincronizar automáticamente tus asignaciones con recordatorios inteligentes."
        badge={
          <Badge variant={connection?.is_active ? 'default' : 'outline'} className="text-xs">
            {connection?.is_active ? 'Conectado' : 'No conectado'}
          </Badge>
        }
      />

      {/* Tarjeta de Estado de Conexión */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarSync className="size-5 text-primary" />
                Estado de la integración OAuth 2.0
              </CardTitle>
              <CardDescription>
                Sincronización bidireccional y sin duplicados con tu calendario principal de Google.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingConn ? (
            <Skeleton className="h-16 w-full" />
          ) : connection && connection.is_active ? (
            <div className="flex flex-col gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    Conectado como {connection.google_email || 'Cuenta de Google'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Calendario destino:{' '}
                    <span className="font-medium text-foreground">{connection.calendar_id}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleSyncAllAssignments}
                  disabled={isSyncingAll || loadingAssignments}
                  className="gap-2"
                >
                  <RefreshCw className={`size-4 ${isSyncingAll ? 'animate-spin' : ''}`} />
                  {isSyncingAll ? 'Sincronizando asignaciones...' : 'Sincronizar asignaciones ahora'}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDisconnect}
                  disabled={disconnectMutation.isPending || isSyncingAll}
                  className="text-destructive hover:bg-destructive/10"
                >
                  {disconnectMutation.isPending ? (
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                  ) : (
                    <Unlink className="mr-1.5 size-4" />
                  )}
                  Desconectar
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  Ninguna cuenta de Google vinculada
                </p>
                <p className="text-xs text-muted-foreground">
                  Al conectar, tus asignaciones se sincronizarán directamente y tus credenciales
                  estarán protegidas en el servidor.
                </p>
              </div>

              <Button
                size="sm"
                onClick={handleConnect}
                disabled={connectMutation.isPending || exchangeMutation.isPending}
              >
                {connectMutation.isPending ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                ) : (
                  <ExternalLink className="mr-1.5 size-4" />
                )}
                Conectar con Google
              </Button>
            </div>
          )}

          {/* Políticas de recordatorios configurados */}
          <div className="grid gap-3 pt-2 sm:grid-cols-5">
            <div className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs text-muted-foreground">
              <Bell className="size-4 shrink-0 text-primary mt-0.5" />
              <div>
                <strong className="block text-foreground">1 semana antes</strong>
                Planificación y confirmación con 7 días de antelación.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs text-muted-foreground">
              <Bell className="size-4 shrink-0 text-primary mt-0.5" />
              <div>
                <strong className="block text-foreground">3 días antes</strong>
                Aviso preventivo intermedio.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs text-muted-foreground">
              <Bell className="size-4 shrink-0 text-primary mt-0.5" />
              <div>
                <strong className="block text-foreground">1 día antes</strong>
                Recordatorio automático 24 horas previas al inicio.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs text-muted-foreground">
              <Bell className="size-4 shrink-0 text-primary mt-0.5" />
              <div>
                <strong className="block text-foreground">2 horas antes</strong>
                Aviso preventivo para preparar la actividad.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs text-muted-foreground">
              <Bell className="size-4 shrink-0 text-primary mt-0.5" />
              <div>
                <strong className="block text-foreground">30 minutos antes</strong>
                Alerta inmediata previa al inicio del evento.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Historial de sincronizaciones */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <CalendarCheck className="size-4 text-primary" />
          Eventos sincronizados recientemente
        </h3>

        {loadingSyncs ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : syncs.length === 0 ? (
          <EmptyState
            icon={CalendarSync}
            title="Sin eventos sincronizados"
            description="Las asignaciones que sincronices con Google Calendar aparecerán registradas aquí con su ID externo para evitar duplicados."
          />
        ) : (
          <div className="rounded-md border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asignación</TableHead>
                  <TableHead>ID Evento Google</TableHead>
                  <TableHead>Última sincronización</TableHead>
                  <TableHead className="text-right">Estado</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {syncs.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-xs">
                      <div className="font-medium text-foreground">
                        {assignmentTitleMap.get(s.assignment_id) ||
                          `${s.assignment_id.substring(0, 8)}...`}
                      </div>
                      {s.status === 'failed' && s.error_message ? (
                        <p className="mt-0.5 text-[11px] text-destructive line-clamp-2">
                          {s.error_message}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {s.external_event_id || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {s.last_synced_at ? new Date(s.last_synced_at).toLocaleString() : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={
                          s.status === 'synced'
                            ? 'default'
                            : s.status === 'failed'
                              ? 'destructive'
                              : 'secondary'
                        }
                        className="text-[10px]"
                      >
                        {s.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={!connection?.is_active || resyncingId === s.assignment_id}
                        onClick={() => handleResetAndResync(s.assignment_id)}
                        title="Borrar referencia previa y crear evento nuevo en Google Calendar"
                      >
                        <RefreshCw
                          className={`mr-1 size-3 ${resyncingId === s.assignment_id ? 'animate-spin' : ''}`}
                        />
                        Re-sincronizar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  )
}
