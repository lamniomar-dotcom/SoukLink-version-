import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pager } from '@/components/Pager'
import { EmptyState, QueryView } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/utils'
import { adjustStock, listInventory } from '@/services/products'
import type { Product } from '@/types'
import { localName } from '@/utils/format'
import { useStoreContext } from './MerchantArea'

function StockRow({ product }: { product: Product }) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const delta = /^[+-]?\d{1,6}$/.test(text.trim()) ? Number(text) : 0
  const apply = useAction(() => adjustStock(product.id, delta), {
    refresh: [['inventory'], ['my-products'], ['products'], ['product'], ['merchant-stats']],
    success: t('merchant.stockUpdated'), onSuccess: () => setText(''),
  })
  return (
    <li className="flex flex-wrap items-center gap-3 p-3">
      <span className="min-w-40 flex-1 font-medium">{localName(product)}</span>
      <span className={cn('min-w-24 text-sm', product.stock <= 5 && 'font-semibold text-destructive')}>
        {product.stock < 1 ? t('product.outOfStock') : `${product.stock} · ${product.unit}`}
      </span>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); if (delta) apply.mutate() }}>
        <Input dir="ltr" className="w-24" value={text} placeholder="+10" aria-label={`${t('merchant.adjust')} : ${localName(product)}`} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" variant="outline" disabled={!delta || product.stock + delta < 0 || apply.isPending}>{t('merchant.apply')}</Button>
      </form>
    </li>
  )
}

export function MerchantInventory() {
  const { t } = useTranslation()
  const store = useStoreContext()
  const [page, setPage] = useState(0)
  const query = useQuery({ queryKey: ['inventory', store.id, page], queryFn: () => listInventory(store.id, page) })
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t('nav.inventory')}</h1>
      <p className="text-sm text-muted-foreground">{t('merchant.adjustHint')}</p>
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? <ul className="divide-y rounded-xl border bg-card">{rows.map((p) => <StockRow key={p.id} product={p} />)}</ul>
              : <EmptyState text={t('product.none')} />}
            <Pager page={page} count={count} onChange={setPage} />
          </>
        )}
      </QueryView>
    </div>
  )
}
