import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/auth'
import { getCart } from '@/services/cart'

export function useCart() {
  const { profile } = useAuth()
  return useQuery({ queryKey: ['cart'], queryFn: getCart, enabled: profile?.role === 'customer' })
}
