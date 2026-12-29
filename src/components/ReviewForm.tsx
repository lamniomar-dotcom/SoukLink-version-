import { Star } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/utils'
import { submitReview } from '@/services/orders'
import type { OrderDetails } from '@/types'

export function ReviewForm({ order }: { order: OrderDetails }) {
  const { t } = useTranslation()
  const [rating, setRating] = useState(order.review?.rating ?? 0)
  const [comment, setComment] = useState(order.review?.comment ?? '')
  const send = useAction(() => submitReview(order.id, rating, comment), {
    refresh: [['order'], ['reviews'], ['store'], ['stores']], success: t('order.reviewSent'),
  })
  return (
    <section className="space-y-4 rounded-xl border bg-card p-5">
      <h2 className="text-lg font-semibold">{t('order.reviewTitle')}</h2>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} type="button" aria-label={t('order.stars', { count: value })} aria-pressed={rating === value} onClick={() => setRating(value)}>
            <Star className={cn('size-7 text-amber-500', value <= rating && 'fill-amber-400')} />
          </button>
        ))}
      </div>
      <Field label={t('order.reviewComment')}>
        <Textarea value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <Button disabled={!rating || send.isPending} onClick={() => send.mutate()}>{t('order.reviewSend')}</Button>
    </section>
  )
}
