import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { ROUTES } from '@/lib/constants'
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/lib/validations'

export function ForgotPasswordPage() {
  const { sendPasswordResetEmail, isSupabaseReady } = useAuth()
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { email: '' },
  })

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null)
    try {
      await sendPasswordResetEmail(values.email)
      setSubmittedEmail(values.email)
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'No se pudo enviar el enlace de recuperación.',
      )
    }
  }

  if (submittedEmail) {
    return (
      <div className="space-y-4 rounded-lg border border-border bg-card p-5">
        <div className="flex items-center gap-2.5">
          <MailCheck className="size-5 text-emerald-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-foreground">Instrucciones enviadas</h2>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Si existe una cuenta asociada a{' '}
          <strong className="text-foreground">{submittedEmail}</strong>, recibirás un enlace seguro
          para restablecer tu contraseña.
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to={ROUTES.AUTH.LOGIN}>Volver a iniciar sesión</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Recuperar contraseña
        </h2>
        <p className="text-sm text-muted-foreground">
          Ingresa tu correo electrónico para recibir un enlace de recuperación.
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
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Correo electrónico</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    enterKeyHint="done"
                    placeholder="nombre@correo.com"
                    required
                    {...field}
                  />
                </FormControl>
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
                Enviando enlace...
              </>
            ) : (
              'Enviar enlace de recuperación'
            )}
          </Button>
        </form>
      </Form>

      <Button asChild variant="ghost" size="sm" className="w-full text-xs">
        <Link to={ROUTES.AUTH.LOGIN}>
          <ArrowLeft className="mr-1.5 size-3.5" aria-hidden="true" />
          Volver a iniciar sesión
        </Link>
      </Button>
    </div>
  )
}
