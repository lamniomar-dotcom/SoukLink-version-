import { supabase } from '@/lib/supabase'
import type { Fulfillment, MerchantStats, Order, OrderDetails, OrderStatus, Page, PaymentMethod } from '@/types'
import { pageRange, run, runPage } from './query'

export interface OrderFilter {
  customerId?: string
  storeId?: string
  status?: OrderStatus | ''
  page: number
}

export function listOrders(filter: OrderFilter): Promise<Page<Order>> {
  let query = supabase.from('orders').select('*, payment:payments(method, status)', { count: 'exact' })
  if (filter.customerId) query = query.eq('customer_id', filter.customerId)
  if (filter.storeId) query = query.eq('store_id', filter.storeId)
  if (filter.status) query = query.eq('status', filter.status)
  return runPage(query.order('created_at', { ascending: false }).order('id').range(...pageRange(filter.page)))
}

export const getOrder = (id: string) =>
  run<OrderDetails | null>(
    supabase
      .from('orders')
      .select(
        '*, payment:payments(method, status), items:order_items(*), history:order_status_history(status, created_at), review:reviews(rating, comment)',
      )
      .eq('id', id)
      .order('id', { referencedTable: 'order_status_history' })
      .maybeSingle(),
  )

export interface PlaceOrderInput {
  fulfillment: Fulfillment
  paymentMethod: PaymentMethod
  /** Total shown to the customer; the database refuses the order if it no longer matches. */
  expectedTotal: number
  addressId: string | null
  contactName: string
  contactPhone: string
  notes: string
}

export const placeOrder = (input: PlaceOrderInput) =>
  run<string>(
    supabase.rpc('place_order', {
      p_fulfillment: input.fulfillment,
      p_payment_method: input.paymentMethod,
      p_expected_total: input.expectedTotal,
      p_address: input.addressId,
      p_contact_name: input.contactName,
      p_contact_phone: input.contactPhone,
      p_notes: input.notes,
    }),
  )

export const updateOrderStatus = (id: string, status: OrderStatus) =>
  run<null>(supabase.rpc('update_order_status', { p_order: id, p_status: status }))

export const confirmCashPayment = (id: string) => run<null>(supabase.rpc('confirm_cash_payment', { p_order: id }))

export const submitReview = (id: string, rating: number, comment: string) =>
  run<null>(supabase.rpc('submit_review', { p_order: id, p_rating: rating, p_comment: comment }))

export const getMerchantStats = () => run<MerchantStats>(supabase.rpc('merchant_stats'))

export const onlinePaymentsEnabled = async () =>
  (await run<{ online_payments_enabled: boolean }>(
    supabase.from('platform_settings').select('online_payments_enabled').single(),
  )).online_payments_enabled
