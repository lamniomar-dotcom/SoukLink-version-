import { useQuery } from '@tanstack/react-query'
import { MapPin, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { Picture } from '@/components/Picture'
import { ProductBrowser } from '@/components/ProductBrowser'
import { EmptyState, QueryView } from '@/components/states'
import { Rating } from '@/components/StoreCard'
import { getStore, listReviews } from '@/services/stores'
import { formatDate, formatPrice } from '@/utils/format'

export function StorePage() {
  const { t } = useTranslation()
  const id = useParams().id!
  const query = useQuery({ queryKey: ['store', id], queryFn: () => getStore(id) })
  const reviews = useQuery({ queryKey: ['reviews', id], queryFn: () => listReviews(id) })

  return (
    <QueryView query={query}>
      {(store) => store ? (
        <div className="space-y-8">
          <section className="overflow-hidden rounded-2xl border sm:flex">
            <Picture src={store.image_url} fallback="🏪" className="h-44 w-full sm:h-auto sm:w-72" />
            <div className="space-y-2 p-5">
              <h1 className="text-2xl font-bold">{store.name}</h1>
              <div className="flex flex-wrap items-center gap-3">
                <Rating store={store} />
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">{store.is_open ? t('store.open') : t('store.closed')}</span>
              </div>
              {store.description && <p className="whitespace-pre-line">{store.description}</p>}
              <p className="flex items-center gap-2 text-sm"><MapPin className="size-4 shrink-0" aria-hidden />{store.address}, {store.city}</p>
              <p className="flex items-center gap-2 text-sm">
                <Phone className="size-4 shrink-0" aria-hidden /><a dir="ltr" href={`tel:${store.phone}`} className="underline">{store.phone}</a>
              </p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {store.delivery_enabled && (
                  <li>{store.delivery_fee ? `${t('store.deliveryFee')} : ${formatPrice(store.delivery_fee)}` : t('store.freeDelivery')}</li>
                )}
                {store.pickup_enabled && <li>{t('store.pickup')}</li>}
                {store.min_order > 0 && <li>{t('store.minOrder')} : {formatPrice(store.min_order)}</li>}
              </ul>
            </div>
          </section>
          <ProductBrowser storeId={store.id} />
          <section className="space-y-3">
            <h2 className="text-xl font-bold">{t('store.reviews')}</h2>
            <QueryView query={reviews}>
              {(rows) => rows.length ? rows.map((review) => (
                <article key={review.id} className="rounded-lg border p-4">
                  <p className="font-medium">
                    {review.author_name}{' '}
                    <span className="text-amber-600" role="img" aria-label={t('order.stars', { count: review.rating })}>{'★'.repeat(review.rating)}</span>
                  </p>
                  {review.comment && <p>{review.comment}</p>}
                  <p className="text-xs text-muted-foreground">{formatDate(review.created_at)}</p>
                </article>
              )) : <p className="text-muted-foreground">{t('store.noReviews')}</p>}
            </QueryView>
          </section>
        </div>
      ) : <EmptyState text={t('store.notFound')} />}
    </QueryView>
  )
}
