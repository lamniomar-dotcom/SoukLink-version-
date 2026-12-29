import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/auth'
import { getMyStore } from '@/services/stores'

export function useMyStore() {
  const { userId, profile } = useAuth()
  return useQuery({
    queryKey: ['my-store'],
    queryFn: () => getMyStore(userId!),
    enabled: profile?.role === 'merchant',
  })
}
