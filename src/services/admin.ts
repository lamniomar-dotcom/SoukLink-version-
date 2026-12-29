import { supabase } from '@/lib/supabase'
import type {
  AdminStats, CategoryInput, Page, PaymentStatus, PaymentWithOrder, Profile, Role, StoreStatus, StoreWithOwner,
} from '@/types'
import { cleanSearch, pageRange, run, runPage } from './query'

export const getAdminStats = () => run<AdminStats>(supabase.rpc('admin_stats'))

export function listUsers(role: Role, search: string, page: number): Promise<Page<Profile>> {
  let query = supabase.from('profiles').select('*', { count: 'exact' }).eq('role', role)
  const term = cleanSearch(search)
  if (term) query = query.or(`full_name.ilike."%${term}%",email.ilike."%${term}%"`)
  return runPage(query.order('created_at', { ascending: false }).order('id').range(...pageRange(page)))
}

export const setUserSuspended = (id: string, suspended: boolean) =>
  run<null>(supabase.rpc('admin_set_suspended', { p_user: id, p_suspended: suspended }))

export function listAllStores(status: StoreStatus | '', page: number): Promise<Page<StoreWithOwner>> {
  let query = supabase
    .from('stores')
    .select('*, owner:profiles!stores_owner_id_fkey(full_name, email, phone)', { count: 'exact' })
  if (status) query = query.eq('status', status)
  return runPage(query.order('created_at', { ascending: false }).order('id').range(...pageRange(page)))
}

export const setStoreStatus = (id: string, status: StoreStatus) =>
  run<null>(supabase.rpc('admin_set_store_status', { p_store: id, p_status: status }))

export function listPayments(status: PaymentStatus | '', page: number): Promise<Page<PaymentWithOrder>> {
  let query = supabase
    .from('payments')
    .select('*, order:orders(id, order_number, store_name, contact_name)', { count: 'exact' })
  if (status) query = query.eq('status', status)
  return runPage(query.order('created_at', { ascending: false }).order('id').range(...pageRange(page)))
}

export const createCategory = (input: CategoryInput) => run<null>(supabase.from('categories').insert(input))
export const updateCategory = (id: string, input: CategoryInput) =>
  run<{ id: string }>(supabase.from('categories').update(input).eq('id', id).select('id').single())
export const deleteCategory = (id: string) => run<null>(supabase.from('categories').delete().eq('id', id))
