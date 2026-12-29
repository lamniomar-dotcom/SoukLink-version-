import { supabase } from '@/lib/supabase'
import type { Page, Review, Store, StoreInput } from '@/types'
import { cleanSearch, pageRange, run, runPage } from './query'

export function listStores(filter: { search?: string; city?: string; page?: number }): Promise<Page<Store>> {
  let query = supabase.from('stores').select('*', { count: 'exact' }).eq('status', 'approved')
  const search = cleanSearch(filter.search ?? '')
  const city = cleanSearch(filter.city ?? '')
  if (search) query = query.ilike('name', `%${search}%`)
  if (city) query = query.ilike('city', `%${city}%`)
  return runPage(
    query.order('rating_avg', { ascending: false }).order('name').order('id').range(...pageRange(filter.page ?? 0)),
  )
}

export const getStore = (id: string) =>
  run<Store | null>(supabase.from('stores').select('*').eq('id', id).maybeSingle())

export const listReviews = (storeId: string) =>
  run<Review[]>(
    supabase.from('reviews').select('id, author_name, rating, comment, created_at')
      .eq('store_id', storeId).order('created_at', { ascending: false }).limit(20),
  )

export const getMyStore = (ownerId: string) =>
  run<Store | null>(supabase.from('stores').select('*').eq('owner_id', ownerId).maybeSingle())

export const createStore = (ownerId: string, input: StoreInput) =>
  run<null>(supabase.from('stores').insert({ ...input, owner_id: ownerId }))

export const updateStore = (id: string, input: Partial<StoreInput & { is_open: boolean }>) =>
  run<{ id: string }>(supabase.from('stores').update(input).eq('id', id).select('id').single())

export const resubmitStore = () => run<null>(supabase.rpc('resubmit_store'))
