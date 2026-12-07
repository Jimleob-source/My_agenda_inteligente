import type { Session, User } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue } from '@/hooks/use-auth'
import { ROUTES } from '@/lib/constants'
import {
  isSupabaseConfigured,
  normalizeSupabaseError,
  requireSupabaseClient,
  supabase,
} from '@/lib/supabase'

const PREVIEW_MODE_STORAGE_KEY = 'agenda-inteligente-preview-mode'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured)
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(() => {
    if (isSupabaseConfigured || typeof window === 'undefined') return false
    return window.sessionStorage.getItem(PREVIEW_MODE_STORAGE_KEY) === 'true'
  })

  useEffect(() => {
    if (!supabase) return

    let isMounted = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted) return
        setSession(data.session)
        setUser(data.session?.user ?? null)
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setIsLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
      throw new Error(normalizeSupabaseError(error).message)
    }
  }, [])

  const signUpWithPassword = useCallback(
    async (fullName: string, email: string, password: string) => {
      const client = requireSupabaseClient()
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
          emailRedirectTo: `${window.location.origin}${ROUTES.DASHBOARD}`,
        },
      })
      if (error) {
        throw new Error(normalizeSupabaseError(error).message)
      }
      return {
        requiresEmailConfirmation: !data.session,
      }
    },
    [],
  )

  const sendPasswordResetEmail = useCallback(async (email: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${ROUTES.AUTH.RESET_PASSWORD}`,
    })
    if (error) {
      throw new Error(normalizeSupabaseError(error).message)
    }
  }, [])

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.updateUser({ password: newPassword })
    if (error) {
      throw new Error(normalizeSupabaseError(error).message)
    }
  }, [])

  const enterPreviewMode = useCallback(() => {
    if (isSupabaseConfigured) return
    window.sessionStorage.setItem(PREVIEW_MODE_STORAGE_KEY, 'true')
    setIsPreviewMode(true)
  }, [])

  const exitPreviewMode = useCallback(() => {
    window.sessionStorage.removeItem(PREVIEW_MODE_STORAGE_KEY)
    setIsPreviewMode(false)
  }, [])

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) {
      exitPreviewMode()
      return
    }
    const client = requireSupabaseClient()
    const { error } = await client.auth.signOut()
    if (error) {
      throw new Error(normalizeSupabaseError(error).message)
    }
  }, [exitPreviewMode])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      isAuthenticated: Boolean(session && user),
      isSupabaseReady: isSupabaseConfigured,
      isPreviewMode: !isSupabaseConfigured && isPreviewMode,
      signInWithPassword,
      signUpWithPassword,
      sendPasswordResetEmail,
      updatePassword,
      signOut,
      enterPreviewMode,
      exitPreviewMode,
    }),
    [
      user,
      session,
      isLoading,
      isPreviewMode,
      signInWithPassword,
      signUpWithPassword,
      sendPasswordResetEmail,
      updatePassword,
      signOut,
      enterPreviewMode,
      exitPreviewMode,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
