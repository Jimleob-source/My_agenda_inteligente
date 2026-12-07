import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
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
import { Input } from '@/components/ui/input'
import { ROUTES } from '@/lib/constants'
import { registerSchema, type RegisterFormValues } from '@/lib/validations'
import { PasswordField } from '../components/password-field'
import { SupabaseStatusNotice } from '../components/supabase-status-notice'

export function RegisterPage() {
  const { signUpWithPassword, isSupabaseReady } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null)

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
  })

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null)
    try {
      const result = await signUpWithPassword(values.fullName, values.email, values.password)
      if (result.requiresEmailConfirmation) {
        setEmailSentTo(values.email)
      } else {
        toast.success('Cuenta creada correctamente.')
        navigate(ROUTES.DASHBOARD, { replace: true })
      }
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'No se pudo crear la cuenta.')
    }
  }

  if (emailSentTo) {
    return (
      <div className="space-y-4 rounded-lg border border-border bg-card p-5">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="size-5 text-emerald-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-foreground">Revisa tu correo electrónico</h2>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Enviamos un enlace de confirmación a{' '}
          <strong className="text-foreground">{emailSentTo}</strong>. Confirma tu cuenta para
          acceder a Agenda Inteligente.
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
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Crear cuenta</h2>
        <p className="text-sm text-muted-foreground">
          Configura tu espacio personal y organizacional en Agenda Inteligente.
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
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre completo</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    placeholder="Ej. Ana María Gómez"
                    required
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Correo electrónico</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="nombre@correo.com"
                    required
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contraseña</FormLabel>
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
                Creando cuenta...
              </>
            ) : (
              'Crear cuenta'
            )}
          </Button>
        </form>
      </Form>

      <SupabaseStatusNotice />

      <p className="text-center text-xs text-muted-foreground">
        ¿Ya tienes una cuenta?{' '}
        <Link
          to={ROUTES.AUTH.LOGIN}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Iniciar sesión
        </Link>
      </p>
    </div>
  )
}
