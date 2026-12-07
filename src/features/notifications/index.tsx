import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Bell, Calendar, Check, CheckCheck, Clock, DollarSign, Info, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useDeleteNotification,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useUserNotifications,
} from './hooks/use-notifications'

export function NotificationsPage() {
  const { user } = useAuth()
  const { data: notifications = [], isLoading } = useUserNotifications(user?.id)
  const markReadMutation = useMarkNotificationAsRead()
  const markAllReadMutation = useMarkAllNotificationsAsRead()
  const deleteMutation = useDeleteNotification()

  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')

  const unreadCount = notifications.filter((n) => !n.read_at).length

  const handleMarkAsRead = async (id: string) => {
    try {
      await markReadMutation.mutateAsync(id)
      toast.success('Notificación marcada como leída')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar'
      toast.error(msg)
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user) return
    try {
      await markAllReadMutation.mutateAsync(user.id)
      toast.success('Todas las notificaciones marcadas como leídas')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar'
      toast.error(msg)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Notificación eliminada')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar'
      toast.error(msg)
    }
  }

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.read_at
    if (filter === 'read') return Boolean(n.read_at)
    return true
  })

  const getNotificationIcon = (n: (typeof notifications)[0]) => {
    if (n.related_obligation_id) {
      return <DollarSign className="h-4 w-4 text-rose-500" />
    }
    if (n.related_assignment_id) {
      return <Calendar className="h-4 w-4 text-primary" />
    }
    return <Info className="h-4 w-4 text-blue-500" />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notificaciones y alertas"
        description="Centro unificado de recordatorios de agenda, vencimientos financieros y sincronizaciones."
        actions={
          <div className="flex items-center gap-2">
            <Select value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread' | 'read')}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas ({notifications.length})</SelectItem>
                <SelectItem value="unread">No leídas ({unreadCount})</SelectItem>
                <SelectItem value="read">Leídas</SelectItem>
              </SelectContent>
            </Select>

            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllAsRead}
                disabled={markAllReadMutation.isPending}
              >
                <CheckCheck className="mr-1.5 h-4 w-4" />
                Marcar todas leídas
              </Button>
            )}
          </div>
        }
      />

      {/* Lista de Notificaciones */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={
            filter === 'unread'
              ? 'No tienes notificaciones pendientes'
              : 'No hay notificaciones registradas'
          }
          description="Aquí recibirás alertas automáticas de tareas próximas a vencer, cuentas por pagar y avisos de presupuesto."
        />
      ) : (
        <div className="space-y-2.5">
          {filteredNotifications.map((n) => {
            const isUnread = !n.read_at

            return (
              <Card
                key={n.id}
                className={`transition-all hover:shadow-sm ${
                  isUnread
                    ? 'border-primary/40 bg-primary/5 dark:bg-primary/10'
                    : 'bg-card opacity-90'
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background border shadow-xs mt-0.5">
                        {getNotificationIcon(n)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4
                            className={`text-sm ${
                              isUnread ? 'font-semibold text-foreground' : 'font-medium'
                            }`}
                          >
                            {n.title}
                          </h4>
                          {isUnread && (
                            <Badge variant="default" className="h-5 px-1.5 text-[10px]">
                              Nueva
                            </Badge>
                          )}
                          <Badge variant="outline" className="h-5 text-[10px] capitalize">
                            {n.channel}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{n.message}</p>
                        <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Programada:{' '}
                          {format(new Date(n.scheduled_at), 'dd MMM yyyy, hh:mm a', { locale: es })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isUnread && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          title="Marcar como leída"
                          onClick={() => handleMarkAsRead(n.id)}
                          disabled={markReadMutation.isPending}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        title="Eliminar notificación"
                        onClick={() => handleDelete(n.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
