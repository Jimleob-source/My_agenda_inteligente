import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  autoCompleteMode: 'current-password' | 'new-password'
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  ({ autoCompleteMode, className, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false)
    const warningId = useId()

    return (
      <div className="relative">
        <Input
          ref={ref}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoCompleteMode}
          className={cn('pr-10', className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-pressed={showPassword}
          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-describedby={warningId}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {showPassword ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
        <span id={warningId} className="sr-only">
          Advertencia: al activar esta opción se mostrará tu contraseña en pantalla.
        </span>
      </div>
    )
  },
)

PasswordField.displayName = 'PasswordField'
