import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { ROUTES } from '@/lib/constants'
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/lib/validations'
import { PasswordField } from '../components/password-field'

export function ResetPasswordPage() {
  const { updatePassword, isSupabaseReady } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { password: '' },
  })

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null)
    try {
      await updatePassword(values.password)
      toast.success('Contraseña actualizada correctamente.')
      navigate(ROUTES.DASHBOARD, { replace: true })
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'No se pudo actualizar la contraseña.',
      )
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Definir nueva contraseña
        </h2>
        <p className="text-sm text-muted-foreground">
          Ingresa tu nueva contraseña para completar la recuperación de tu cuenta.
        </p>
      </div>

      <Form {...form}>
        <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          {serverError ? (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {serverError}
            </div>
          ) : null}

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nueva contraseña</FormLabel>
                <FormControl>
                  <PasswordField
                    autoCompleteMode="new-password"
                    enterKeyHint="done"
                    minLength={8}
                    required
                    {...field}
                  />
                </FormControl>
                <FormDescription className="text-xs">Mínimo 8 caracteres.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={form.formState.isSubmitting || !isSupabaseReady}
          >
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                Guardando...
              </>
            ) : (
              'Actualizar contraseña'
            )}
          </Button>
        </form>
      </Form>
    </div>
  )
}
