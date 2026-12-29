import { MapPin, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Picture } from '@/components/Picture'
import type { Store } from '@/types'
import { formatPrice } from '@/utils/format'

export function Rating({ store }: { store: Pick<Store, 'rating_avg' | 'rating_count'> }) {
  const { t } = useTranslation()
  if (!store.rating_count) return <span className="text-sm text-muted-foreground">{t('store.noReviews')}</span>
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-amber-400 text-amber-500" aria-hidden />
      {store.rating_avg.toFixed(1)} <span className="text-muted-foreground">({store.rating_count})</span>
    </span>
  )
}

export function StoreCard({ store }: { store: Store }) {
  const { t } = useTranslation()
  return (
    <Link to={`/stores/${store.id}`} className="overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      <Picture src={store.image_url} fallback="🏪" className="h-36 w-full" />
      <div className="space-y-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">{store.name}</h3>
          {!store.is_open && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{t('store.closed')}</span>}
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4" aria-hidden />{store.city}</p>
        <Rating store={store} />
        <p className="text-sm text-muted-foreground">
          {[
            store.delivery_enabled &&
              (store.delivery_fee ? `${t('store.delivery')} ${formatPrice(store.delivery_fee)}` : t('store.freeDelivery')),
            store.pickup_enabled && t('store.pickup'),
          ].filter(Boolean).join(' · ')}
        </p>
      </div>
    </Link>
  )
}
