import { supabase } from '@/lib/supabase'
import type { Cart } from '@/types'
import { run } from './query'

export const getCart = () =>
  run<Cart | null>(
    supabase
      .from('carts')
      .select('id, store_id, store:stores(*), items:cart_items(id, quantity, product_id, product:products(*))')
      .order('created_at', { referencedTable: 'cart_items' })
      .maybeSingle(),
  )

export const addToCart = (productId: string, quantity: number, replace: boolean) =>
  run<null>(supabase.rpc('add_to_cart', { p_product: productId, p_quantity: quantity, p_replace: replace }))

export const setCartQuantity = (productId: string, quantity: number) =>
  run<null>(supabase.rpc('set_cart_quantity', { p_product: productId, p_quantity: quantity }))
