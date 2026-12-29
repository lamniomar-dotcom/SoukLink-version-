import { createContext, useContext } from 'react'
import type { Profile } from '@/types'

export interface AuthValue {
  /** Signed-in user id, or null for a visitor. */
  userId: string | null
  profile: Profile | null
  loading: boolean
  error: unknown
  retry: () => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
