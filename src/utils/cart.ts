import type { Cart, CartItem, Fulfillment } from '@/types'

/** Rounds to centimes, so sums match the database's exact decimals. */
export const roundMoney = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100

export const isItemAvailable = (item: CartItem) =>
  item.product !== null && item.product.is_active && item.product.stock >= item.quantity

export function cartTotals(cart: Cart, fulfillment: Fulfillment) {
  const subtotal = roundMoney(cart.items.reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0))
  const deliveryFee = fulfillment === 'delivery' ? (cart.store?.delivery_fee ?? 0) : 0
  return { subtotal, deliveryFee, total: roundMoney(subtotal + deliveryFee) }
}

/** Reason the cart cannot be ordered, or null when it can. */
export function cartProblem(cart: Cart): 'closed' | 'items' | 'minimum' | null {
  if (!cart.store || cart.store.status !== 'approved' || !cart.store.is_open) return 'closed'
  if (!cart.items.every(isItemAvailable)) return 'items'
  if (cartTotals(cart, 'pickup').subtotal < cart.store.min_order) return 'minimum'
  return null
}
