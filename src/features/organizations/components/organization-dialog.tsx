import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import type { Organization } from '../api/organizations-api'
import { useCreateOrganization, useUpdateOrganization } from '../hooks/use-organizations'

const orgFormSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(100),
  description: z.string().trim().max(500).optional(),
})

type OrgFormValues = z.infer<typeof orgFormSchema>

export interface OrganizationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orgToEdit?: Organization | null
}

export function OrganizationDialog({ open, onOpenChange, orgToEdit }: OrganizationDialogProps) {
  const { user } = useAuth()
  const createMutation = useCreateOrganization()
  const updateMutation = useUpdateOrganization()

  const form = useForm<OrgFormValues>({
    resolver: zodResolver(orgFormSchema),
    defaultValues: {
      name: orgToEdit?.name ?? '',
      description: orgToEdit?.description ?? '',
    },
  })

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const onSubmit = async (values: OrgFormValues) => {
    if (!user) {
      toast.error('Debes haber iniciado sesión para gestionar organizaciones.')
      return
    }

    try {
      if (orgToEdit) {
        await updateMutation.mutateAsync({
          orgId: orgToEdit.id,
          updates: {
            name: values.name,
            description: values.description || null,
          },
        })
        toast.success('Organización actualizada con éxito.')
      } else {
        await createMutation.mutateAsync({
          name: values.name,
          description: values.description || null,
          userId: user.id,
        })
        toast.success('Organización creada con éxito.')
      }
      onOpenChange(false)
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar la organización.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{orgToEdit ? 'Editar organización' : 'Nueva organización'}</DialogTitle>
          <DialogDescription>
            Crea o actualiza un espacio de trabajo colaborativo para gestionar asignaciones
            compartidas.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la organización</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Empresa ABC o Consejo Directivo" {...field} />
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
                  <FormLabel>Descripción (opcional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Propósito del equipo, departamento o comité..."
                      rows={3}
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                ) : orgToEdit ? (
                  'Guardar cambios'
                ) : (
                  'Crear organización'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
