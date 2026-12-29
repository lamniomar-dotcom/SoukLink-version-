import { useTranslation } from 'react-i18next'
import { formatPrice } from '@/utils/format'

export function Totals({ subtotal, deliveryFee, total }: { subtotal: number; deliveryFee: number; total: number }) {
  const { t } = useTranslation()
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-sm">
      <dt>{t('cart.subtotal')}</dt><dd className="text-end">{formatPrice(subtotal)}</dd>
      <dt>{t('cart.deliveryFee')}</dt><dd className="text-end">{formatPrice(deliveryFee)}</dd>
      <dt className="border-t pt-2 text-base font-bold">{t('cart.total')}</dt>
      <dd className="border-t pt-2 text-end text-base font-bold text-primary">{formatPrice(total)}</dd>
    </dl>
  )
}
