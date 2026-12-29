import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'

/** Refreshes orders and notifications as soon as the database sends a new notification. */
export function useLiveUpdates(userId: string | null) {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => {
          for (const key of ['notifications', 'orders', 'order', 'merchant-stats', 'my-store', 'admin-stats', 'admin-stores']) {
            void queryClient.invalidateQueries({ queryKey: [key] })
          }
        },
      )
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [userId, queryClient])
}
