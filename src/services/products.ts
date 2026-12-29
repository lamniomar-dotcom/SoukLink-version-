import { supabase } from '@/lib/supabase'
import type { Category, Page, Product, ProductInput, ProductWithStore } from '@/types'
import { cleanSearch, pageRange, run, runPage } from './query'

export const listCategories = () =>
  run<Category[]>(supabase.from('categories').select('*').order('sort_order').order('name_fr'))

export function listProducts(filter: {
  search?: string
  categoryId?: string
  storeId?: string
  page?: number
}): Promise<Page<ProductWithStore>> {
  let query = supabase
    .from('products')
    .select('*, store:stores!inner(id, name, city, is_open)', { count: 'exact' })
    .eq('is_active', true)
    .eq('store.status', 'approved')
  const search = cleanSearch(filter.search ?? '')
  if (search) query = query.or(`name_fr.ilike."%${search}%",name_ar.ilike."%${search}%"`)
  if (filter.categoryId) query = query.eq('category_id', filter.categoryId)
  if (filter.storeId) query = query.eq('store_id', filter.storeId)
  return runPage(query.order('created_at', { ascending: false }).order('id').range(...pageRange(filter.page ?? 0)))
}

export const getProduct = (id: string) =>
  run<ProductWithStore | null>(
    supabase.from('products').select('*, store:stores!inner(id, name, city, is_open)').eq('id', id).maybeSingle(),
  )

/** Every product of the merchant's own store, including hidden ones. */
export function listMyProducts(storeId: string, search: string, page: number): Promise<Page<Product>> {
  let query = supabase.from('products').select('*', { count: 'exact' }).eq('store_id', storeId)
  const term = cleanSearch(search)
  if (term) query = query.or(`name_fr.ilike."%${term}%",name_ar.ilike."%${term}%"`)
  return runPage(query.order('name_fr').order('id').range(...pageRange(page)))
}

export const listInventory = (storeId: string, page: number) =>
  runPage<Product>(
    supabase.from('products').select('*', { count: 'exact' }).eq('store_id', storeId)
      .order('stock').order('id').range(...pageRange(page)),
  )

export const createProduct = (storeId: string, input: ProductInput, stock: number) =>
  run<null>(supabase.from('products').insert({ ...input, store_id: storeId, stock }))

export const updateProduct = (id: string, input: Partial<ProductInput>) =>
  run<{ id: string }>(supabase.from('products').update(input).eq('id', id).select('id').single())

export const deleteProduct = (id: string) => run<null>(supabase.from('products').delete().eq('id', id))

export const adjustStock = (id: string, delta: number) =>
  run<number>(supabase.rpc('adjust_stock', { p_product: id, p_delta: delta }))
