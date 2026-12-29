import type { Fulfillment, Order, OrderStatus } from '@/types'

/** Normal progress of an order. Mirrors update_order_status() in the database, which has the final say. */
export function orderSteps(fulfillment: Fulfillment): OrderStatus[] {
  return fulfillment === 'delivery'
    ? ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed']
    : ['pending', 'confirmed', 'preparing', 'ready', 'completed']
}

export type AdvanceStatus = Exclude<OrderStatus, 'pending' | 'cancelled'>

export function nextStatus(order: Pick<Order, 'status' | 'fulfillment'>): AdvanceStatus | null {
  const steps = orderSteps(order.fulfillment)
  const index = steps.indexOf(order.status)
  return index === -1 ? null : ((steps[index + 1] as AdvanceStatus | undefined) ?? null)
}

/** Cash can be confirmed only at the moment the customer receives the order. */
export const awaitsCash = (order: Pick<Order, 'status' | 'fulfillment' | 'payment'>) =>
  nextStatus(order) === 'completed' && order.payment?.status === 'pending' && order.payment.method !== 'online'
