import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { getProfile } from '@/services/account'
import { AuthContext, type AuthValue } from './auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  // undefined until Supabase has read the stored session
  const [userId, setUserId] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUserId(session?.user.id ?? null)
      // never leave one person's data in memory for the next
      if (event === 'SIGNED_OUT') queryClient.clear()
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  const { data: profile, isLoading, error, refetch } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId!),
    enabled: Boolean(userId),
  })

  const value = useMemo<AuthValue>(
    () => ({
      userId: userId ?? null,
      profile: (userId && profile) || null,
      loading: userId === undefined || isLoading,
      error,
      retry: () => void refetch(),
      signOut: async () => {
        const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
        if (signOutError) throw signOutError
      },
    }),
    [userId, profile, isLoading, error, refetch],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
