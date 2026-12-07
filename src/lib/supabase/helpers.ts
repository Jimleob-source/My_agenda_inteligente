import type { AuthError, PostgrestError } from '@supabase/supabase-js'
import { requireSupabaseClient, supabase } from './client'

export interface NormalizedError {
  code: string
  message: string
  isAuthError: boolean
  isPermissionError: boolean
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: 'El correo electrónico o la contraseña no son correctos.',
  email_not_confirmed:
    'Debes confirmar tu correo electrónico antes de iniciar sesión. Revisa tu bandeja de entrada.',
  user_already_exists: 'Ya existe una cuenta registrada con este correo electrónico.',
  over_email_send_rate_limit:
    'Has realizado demasiados intentos recientes. Espera unos minutos antes de volver a intentarlo.',
  weak_password: 'La contraseña no cumple con los requisitos mínimos de seguridad.',
  same_password: 'La nueva contraseña debe ser diferente a la anterior.',
}

function isPostgrestError(error: unknown): error is PostgrestError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    'details' in error
  )
}

function isAuthError(error: unknown): error is AuthError {
  return (
    typeof error === 'object' &&
    error !== null &&
    '__isAuthError' in error &&
    Boolean((error as { __isAuthError?: boolean }).__isAuthError)
  )
}

/**
 * Normaliza errores de Supabase (Auth, PostgreSQL/RLS, Red) a mensajes seguros
 * para el usuario sin exponer detalles internos de infraestructura o SQL.
 */
export function normalizeSupabaseError(error: unknown): NormalizedError {
  if (isAuthError(error)) {
    const code = error.code ?? 'auth_error'
    const mappedMessage =
      (error.code ? AUTH_ERROR_MESSAGES[error.code] : undefined) ??
      (error.message.toLowerCase().includes('invalid login credentials')
        ? AUTH_ERROR_MESSAGES.invalid_credentials
        : 'No se pudo completar la operación de autenticación.')

    return {
      code,
      message: mappedMessage ?? 'Error de autenticación.',
      isAuthError: true,
      isPermissionError: error.status === 401 || error.status === 403,
    }
  }

  if (isPostgrestError(error)) {
    if (error.code === '42501' || error.code === 'PGRST301') {
      return {
        code: error.code,
        message: 'No tienes permisos para realizar esta acción o acceder a este recurso.',
        isAuthError: false,
        isPermissionError: true,
      }
    }
    if (error.code === '23505') {
      return {
        code: error.code,
        message: 'Ya existe un registro con estos mismos datos.',
        isAuthError: false,
        isPermissionError: false,
      }
    }
    if (error.code === '23503') {
      return {
        code: error.code,
        message: 'No se puede modificar este registro porque está vinculado a otra información.',
        isAuthError: false,
        isPermissionError: false,
      }
    }
    return {
      code: error.code || 'db_error',
      message: 'Ocurrió un problema al procesar la solicitud en la base de datos.',
      isAuthError: false,
      isPermissionError: false,
    }
  }

  if (error instanceof Error) {
    return {
      code: 'application_error',
      message: error.message,
      isAuthError: false,
      isPermissionError: false,
    }
  }

  return {
    code: 'unknown_error',
    message: 'Ocurrió un error inesperado. Intenta nuevamente.',
    isAuthError: false,
    isPermissionError: false,
  }
}

/**
 * Obtiene el usuario autenticado validando el JWT contra Supabase Auth (`getUser`),
 * evitando depender únicamente del estado local en caché.
 */
export async function getVerifiedUser() {
  if (!supabase) return null
  const { data, error } = await supabase.auth.getUser()
  if (error) return null
  return data.user
}

export async function signOutCurrentUser(): Promise<void> {
  const client = requireSupabaseClient()
  const { error } = await client.auth.signOut()
  if (error) {
    throw new Error(normalizeSupabaseError(error).message)
  }
}
