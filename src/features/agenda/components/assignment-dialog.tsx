import { zodResolver } from '@hookform/resolvers/zod'
import { format, parseISO } from 'date-fns'
import { Bell, Building2, Loader2, User } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useUserOrganizations } from '@/features/organizations/hooks/use-organizations'
import type { AssignmentWithReminders } from '../api/assignments-api'
import { useCreateAssignment, useUpdateAssignment } from '../hooks/use-assignments'

const assignmentFormSchema = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio.').max(200),
  description: z.string().trim().max(1000).optional(),
  location: z.string().trim().max(250).optional(),
  start_date: z.string().min(1, 'La fecha de inicio es requerida.'),
  start_time: z.string().min(1, 'La hora de inicio es requerida.'),
  end_time: z.string().optional(),
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
  scope: z.enum(['personal', 'organization']),
  organization_id: z.string().optional(),
  remindersMinutes: z.array(z.number()),
})

type AssignmentFormValues = z.infer<typeof assignmentFormSchema>

export interface AssignmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignmentToEdit?: AssignmentWithReminders | null
  initialDate?: Date
}

export function AssignmentDialog({
  open,
  onOpenChange,
  assignmentToEdit,
  initialDate,
}: AssignmentDialogProps) {
  const { user } = useAuth()
  const { data: userOrgs = [] } = useUserOrganizations(user?.id)
  const createMutation = useCreateAssignment()
  const updateMutation = useUpdateAssignment()

  const defaultDateStr = format(initialDate || new Date(), 'yyyy-MM-dd')
  const defaultStartTime = format(new Date(), 'HH:mm')

  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      title: assignmentToEdit?.title ?? '',
      description: assignmentToEdit?.description ?? '',
      location: assignmentToEdit?.location ?? '',
      start_date: assignmentToEdit
        ? format(parseISO(assignmentToEdit.start_at), 'yyyy-MM-dd')
        : defaultDateStr,
      start_time: assignmentToEdit
        ? format(parseISO(assignmentToEdit.start_at), 'HH:mm')
        : defaultStartTime,
      end_time: assignmentToEdit?.end_at ? format(parseISO(assignmentToEdit.end_at), 'HH:mm') : '',
      status: assignmentToEdit?.status ?? 'pending',
      scope: assignmentToEdit?.scope ?? 'personal',
      organization_id: assignmentToEdit?.organization_id ?? undefined,
      remindersMinutes: assignmentToEdit?.reminders?.map((r) => r.minutes_before) ?? [30],
    },
  })

  const currentScope = form.watch('scope')
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const onSubmit = async (values: AssignmentFormValues) => {
    if (!user) {
      toast.error('Debes haber iniciado sesión para guardar asignaciones.')
      return
    }

    const startAtIso = new Date(`${values.start_date}T${values.start_time}:00`).toISOString()
    const endAtIso = values.end_time
      ? new Date(`${values.start_date}T${values.end_time}:00`).toISOString()
      : null

    const orgId =
      values.scope === 'organization' && values.organization_id ? values.organization_id : null

    try {
      if (assignmentToEdit) {
        await updateMutation.mutateAsync({
          id: assignmentToEdit.id,
          updates: {
            title: values.title,
            description: values.description || null,
            location: values.location || null,
            start_at: startAtIso,
            end_at: endAtIso,
            status: values.status,
            scope: values.scope,
            organization_id: orgId,
          },
        })
        toast.success('Asignación actualizada correctamente.')
      } else {
        await createMutation.mutateAsync({
          assignment: {
            title: values.title,
            description: values.description || null,
            location: values.location || null,
            start_at: startAtIso,
            end_at: endAtIso,
            status: values.status,
            scope: values.scope,
            organization_id: orgId,
            created_by: user.id,
            owner_id: user.id,
          },
          remindersMinutes: values.remindersMinutes,
        })
        toast.success('Asignación creada correctamente.')
      }
      onOpenChange(false)
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar la asignación.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{assignmentToEdit ? 'Editar asignación' : 'Nueva asignación'}</DialogTitle>
          <DialogDescription>
            Registra una actividad o compromiso en tu agenda personal o de equipo.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Reunión con equipo directivo" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="scope"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de agenda</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="personal">
                          <span className="flex items-center gap-1.5">
                            <User className="size-3.5" />
                            Personal
                          </span>
                        </SelectItem>
                        <SelectItem value="organization">
                          <span className="flex items-center gap-1.5">
                            <Building2 className="size-3.5" />
                            Organización
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pendiente</SelectItem>
                        <SelectItem value="confirmed">Confirmada</SelectItem>
                        <SelectItem value="completed">Completada</SelectItem>
                        <SelectItem value="cancelled">Cancelada</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {currentScope === 'organization' ? (
              <FormField
                control={form.control}
                name="organization_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organización</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona una organización" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {userOrgs.map((org) => (
                          <SelectItem key={org.id} value={org.id}>
                            {org.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="start_time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hora inicio</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lugar / Enlace</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Sala de juntas o Google Meet" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción u observaciones</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Detalles adicionales, temas a tratar o notas..."
                      className="resize-none"
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 p-2.5 text-xs text-muted-foreground">
              <Bell className="size-4 shrink-0 text-primary" />
              <span>Recordatorio automático: 30 minutos antes.</span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Guardando...
                  </>
                ) : assignmentToEdit ? (
                  'Actualizar'
                ) : (
                  'Crear asignación'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
