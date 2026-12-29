import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Cart, OrderStatus, Product, Store } from '@/types'

// The translation module reads browser globals when it loads, so define them before the imports.
vi.hoisted(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
  vi.stubGlobal('document', { documentElement: {} })
})

import { cleanSearch } from '@/services/query'
import { cartProblem, cartTotals } from './cart'
import { errorKey } from './errors'
import { safePath } from './navigation'
import { awaitsCash, nextStatus } from './orders'
import { moneyText, toNumber } from './validation'

const store = { status: 'approved', is_open: true, delivery_fee: 15, min_order: 20 } as Store
const product = (price: number, stock = 10, is_active = true) => ({ price, stock, is_active }) as Product
const cart = (items: { product: Product | null; quantity: number }[], overrides: Partial<Store> = {}): Cart => ({
  id: 'c', store_id: 's', store: { ...store, ...overrides }, items: items.map((i, n) => ({ id: `${n}`, product_id: `${n}`, ...i })),
})

describe('cart', () => {
  it('adds the delivery fee only for delivery and avoids floating-point drift', () => {
    const value = cart([{ product: product(0.1), quantity: 3 }, { product: product(12.35), quantity: 3 }])
    expect(cartTotals(value, 'delivery')).toEqual({ subtotal: 37.35, deliveryFee: 15, total: 52.35 })
    expect(cartTotals(value, 'pickup').total).toBe(37.35)
  })
  it('blocks a closed store, unavailable items and a total under the minimum', () => {
    const good = [{ product: product(10), quantity: 2 }]
    expect(cartProblem(cart(good))).toBeNull()
    expect(cartProblem(cart(good, { is_open: false }))).toBe('closed')
    expect(cartProblem(cart(good, { status: 'suspended' }))).toBe('closed')
    expect(cartProblem(cart([{ product: product(10, 1), quantity: 2 }]))).toBe('items')
    expect(cartProblem(cart([{ product: null, quantity: 1 }]))).toBe('items')
    expect(cartProblem(cart([{ product: product(10), quantity: 1 }]))).toBe('minimum')
  })
})

describe('orders', () => {
  it('goes through delivery only for delivery orders', () => {
    expect(nextStatus({ status: 'ready', fulfillment: 'delivery' })).toBe('out_for_delivery')
    expect(nextStatus({ status: 'ready', fulfillment: 'pickup' })).toBe('completed')
    for (const status of ['completed', 'cancelled'] as OrderStatus[]) {
      expect(nextStatus({ status, fulfillment: 'delivery' })).toBeNull()
    }
  })
  it('asks for cash only on handover while unpaid', () => {
    const payment = { method: 'cash_on_delivery', status: 'pending' } as const
    expect(awaitsCash({ status: 'out_for_delivery', fulfillment: 'delivery', payment })).toBe(true)
    expect(awaitsCash({ status: 'ready', fulfillment: 'delivery', payment })).toBe(false)
    expect(awaitsCash({ status: 'out_for_delivery', fulfillment: 'delivery', payment: { ...payment, status: 'paid' } })).toBe(false)
  })
})

describe('input safety', () => {
  it('refuses redirects outside the app', () => {
    expect(safePath('/orders/1?x=2')).toBe('/orders/1?x=2')
    for (const value of ['//evil.test', '/\\evil.test', 'https://evil.test', null]) expect(safePath(value)).toBeNull()
  })
  it('removes filter syntax from searches', () => {
    expect(cleanSearch(' lait",id.eq.(1)% ')).toBe('lait id.eq. 1')
    expect(cleanSearch('زيت الزيتون')).toBe('زيت الزيتون')
  })
  it('accepts French decimals and refuses invalid prices', () => {
    expect(toNumber('12,50')).toBe(12.5)
    expect(moneyText(0.01, 100_000).safeParse('12,50').success).toBe(true)
    for (const value of ['0', '-1', '1.234', 'abc', '', 'NaN', 'Infinity', '100000.01']) expect(moneyText(0.01, 100_000).safeParse(value).success).toBe(false)
  })
})

describe('errors', () => {
  it('recognises database codes and refused uploads', () => {
    expect(errorKey({ message: 'TOO_MANY_PENDING', code: 'P0001' })).toBe('TOO_MANY_PENDING')
    expect(errorKey({ name: 'StorageApiError', message: 'new row violates row-level security policy' })).toBe('UPLOAD_NOT_ALLOWED')
    expect(errorKey({ code: '42501', message: 'permission denied' })).toBe('NOT_ALLOWED')
  })
})

describe('translations', () => {
  let locales: Record<'fr' | 'ar', unknown>
  beforeAll(async () => {
    locales = { fr: (await import('@/locales/fr')).fr, ar: (await import('@/locales/ar')).ar }
  })
  it('uses the same variables in French and Arabic', () => {
    const flatten = (value: unknown, path = ''): [string, string][] =>
      typeof value === 'string'
        ? [[path, (value.match(/{{\w+}}/g) ?? []).sort().join()]]
        : Object.entries(value as object).flatMap(([key, child]) => flatten(child, `${path}.${key}`))
    expect(flatten(locales.ar)).toEqual(flatten(locales.fr))
  })
})
