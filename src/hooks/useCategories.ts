import { useQuery } from '@tanstack/react-query'
import { listCategories } from '@/services/products'

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: listCategories, staleTime: 5 * 60_000 })
