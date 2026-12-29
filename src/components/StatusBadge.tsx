import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { OrderStatus, PaymentStatus, StoreStatus } from '@/types'

const TONES = {
  waiting: 'bg-amber-100 text-amber-900',
  active: 'bg-sky-100 text-sky-900',
  good: 'bg-green-100 text-green-900',
  bad: 'bg-red-100 text-red-900',
}
const TONE_OF: Record<OrderStatus | StoreStatus | PaymentStatus | 'active', keyof typeof TONES> = {
  pending: 'waiting', confirmed: 'active', preparing: 'active', ready: 'active', out_for_delivery: 'active',
  completed: 'good', cancelled: 'bad', approved: 'good', rejected: 'bad', suspended: 'bad',
  paid: 'good', failed: 'bad', refunded: 'waiting', active: 'good',
}

type Props =
  | { kind: 'order'; status: OrderStatus }
  | { kind: 'store'; status: StoreStatus }
  | { kind: 'payment'; status: PaymentStatus }
  | { kind: 'account'; status: 'active' | 'suspended' }

export function StatusBadge(props: Props) {
  const { t } = useTranslation()
  const label =
    props.kind === 'order' ? t(`status.order.${props.status}`)
    : props.kind === 'store' ? t(`status.store.${props.status}`)
    : props.kind === 'payment' ? t(`status.payment.${props.status}`)
    : t(`status.account.${props.status}`)
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', TONES[TONE_OF[props.status]])}>
      {label}
    </span>
  )
}
