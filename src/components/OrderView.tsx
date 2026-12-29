import { useQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ReviewForm } from '@/components/ReviewForm'
import { EmptyState, QueryView } from '@/components/states'
import { StatusBadge } from '@/components/StatusBadge'
import { Totals } from '@/components/Totals'
import { Button } from '@/components/ui/button'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/utils'
import { confirmCashPayment, getOrder, updateOrderStatus } from '@/services/orders'
import type { OrderDetails, OrderStatus, Role } from '@/types'
import { formatDate, formatPrice, localName } from '@/utils/format'
import { awaitsCash, nextStatus, orderSteps } from '@/utils/orders'

const REFRESH = [['order'], ['orders'], ['merchant-stats'], ['admin-stats'], ['inventory'], ['payments']]

function Tracking({ order }: { order: OrderDetails }) {
  const { t } = useTranslation()
  const doneAt = new Map(order.history.map((entry) => [entry.status, entry.created_at]))
  const steps: OrderStatus[] =
    order.status === 'cancelled' ? order.history.map((entry) => entry.status) : orderSteps(order.fulfillment)
  return (
    <ol className="space-y-3">
      {steps.map((step) => {
        const date = doneAt.get(step)
        return (
          <li key={step} aria-current={step === order.status ? 'step' : undefined} className="flex items-center gap-3">
            <span className={cn('flex size-7 items-center justify-center rounded-full border', date && 'border-primary bg-primary text-white')}>
              {date && <Check className="size-4" aria-hidden />}
            </span>
            <span className={cn(!date && 'text-muted-foreground', step === order.status && 'font-semibold')}>
              {t(`status.order.${step}`)}
              {date && <span className="block text-xs font-normal text-muted-foreground">{formatDate(date)}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function OrderActions({ order, role }: { order: OrderDetails; role: Role }) {
  const { t } = useTranslation()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const move = useAction((status: OrderStatus) => updateOrderStatus(order.id, status), {
    refresh: REFRESH, success: t('order.updated'), onSuccess: () => setConfirmCancel(false),
  })
  const cash = useAction(() => confirmCashPayment(order.id), { refresh: REFRESH, success: t('order.updated') })
  const next = role === 'customer' ? null : nextStatus(order)
  const needsCash = role !== 'customer' && awaitsCash(order)
  const canCancel = order.payment?.status !== 'paid' &&
    (role === 'customer' ? order.status === 'pending' : order.status !== 'completed' && order.status !== 'cancelled')
  if (!next && !canCancel) return null
  return (
    <section className="space-y-3 rounded-xl border bg-card p-5">
      <h2 className="text-lg font-semibold">{t('order.manage')}</h2>
      {needsCash && <p className="text-sm text-muted-foreground">{t('order.cashHint')}</p>}
      <div className="flex flex-wrap gap-2">
        {needsCash && (
          <Button disabled={cash.isPending} onClick={() => cash.mutate()}>{t('order.cashReceived')} ({formatPrice(order.total)})</Button>
        )}
        {next && !needsCash && <Button disabled={move.isPending} onClick={() => move.mutate(next)}>{t(`order.advance.${next}`)}</Button>}
        {canCancel && <Button variant="outline" onClick={() => setConfirmCancel(true)}>{t('order.cancel')}</Button>}
      </div>
      <ConfirmDialog
        open={confirmCancel} title={t('order.cancelConfirm')} action={t('order.cancel')} destructive
        pending={move.isPending} onConfirm={() => move.mutate('cancelled')} onClose={() => setConfirmCancel(false)}
      />
    </section>
  )
}

/** Order page shared by customers, merchants and administrators. */
export function OrderView({ role }: { role: Role }) {
  const { t } = useTranslation()
  const id = useParams().id!
  // The interval covers a dropped live connection.
  const query = useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id), refetchInterval: 60_000 })
  const back = role === 'customer' ? '/orders' : `/${role}/orders`
  return (
    <QueryView query={query}>
      {(order) => order ? (
        <div className="space-y-6">
          <div>
            <Link to={back} className="text-sm text-primary underline">{t('common.back')}</Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold">{t('order.title', { number: order.order_number })}</h1>
              <StatusBadge kind="order" status={order.status} />
            </div>
            <p className="text-sm text-muted-foreground">{formatDate(order.created_at)} · {order.store_name}</p>
          </div>
          <OrderActions order={order} role={role} />
          <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
            <section className="space-y-4 rounded-xl border bg-card p-5">
              <h2 className="text-lg font-semibold">{t('order.items')}</h2>
              <ul className="divide-y">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 py-2 text-sm">
                    <span>
                      {item.quantity} × {localName({ name_fr: item.product_name_fr, name_ar: item.product_name_ar })}
                      <span className="block text-muted-foreground">{formatPrice(item.unit_price)} / {item.unit}</span>
                    </span>
                    <span>{formatPrice(item.line_total)}</span>
                  </li>
                ))}
              </ul>
              <Totals subtotal={order.subtotal} deliveryFee={order.delivery_fee} total={order.total} />
            </section>
            <div className="space-y-6">
              <section className="space-y-4 rounded-xl border bg-card p-5">
                <h2 className="text-lg font-semibold">{t('order.tracking')}</h2>
                <Tracking order={order} />
              </section>
              <section className="space-y-2 rounded-xl border bg-card p-5 text-sm">
                <h2 className="text-lg font-semibold">{t(`store.${order.fulfillment}`)}</h2>
                <p>{order.contact_name} · <a dir="ltr" className="underline" href={`tel:${order.contact_phone}`}>{order.contact_phone}</a></p>
                {order.delivery_street && <p>{order.delivery_street}, {order.delivery_city}</p>}
                {order.notes && <p className="whitespace-pre-line text-muted-foreground">{order.notes}</p>}
                {order.payment && (
                  <p className="flex flex-wrap items-center gap-2 border-t pt-3">
                    {t(`status.method.${order.payment.method}`)} <StatusBadge kind="payment" status={order.payment.status} />
                  </p>
                )}
              </section>
            </div>
          </div>
          {role === 'customer' && order.status === 'completed' && <ReviewForm key={order.id} order={order} />}
        </div>
      ) : <EmptyState text={t('order.notFound')} />}
    </QueryView>
  )
}
