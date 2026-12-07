import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export interface AuthContextValue {
  user: User | null
  session: Session | null
  isLoading: boolean
  isAuthenticated: boolean
  isSupabaseReady: boolean
  isPreviewMode: boolean
  signInWithPassword: (email: string, password: string) => Promise<void>
  signUpWithPassword: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<{ requiresEmailConfirmation: boolean }>
  sendPasswordResetEmail: (email: string) => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
  signOut: () => Promise<void>
  enterPreviewMode: () => void
  exitPreviewMode: () => void
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.')
  }
  return context
}
