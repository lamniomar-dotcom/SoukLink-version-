import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Pager } from '@/components/Pager'
import { ProductCard } from '@/components/ProductCard'
import { SearchForm } from '@/components/SearchForm'
import { EmptyState, QueryView } from '@/components/states'
import { useCategories } from '@/hooks/useCategories'
import { cn } from '@/lib/utils'
import { listProducts } from '@/services/products'
import { localName } from '@/utils/format'
import { pageParam } from '@/utils/navigation'

/** Product search with categories, for the whole marketplace or for one store. */
export function ProductBrowser({ storeId }: { storeId?: string }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const categories = useCategories()
  const filter = {
    search: params.get('q') ?? '', categoryId: params.get('category') ?? '', storeId, page: pageParam(params),
  }
  const query = useQuery({ queryKey: ['products', filter], queryFn: () => listProducts(filter) })

  const update = (changes: Record<string, string>) => {
    const next = { q: filter.search, category: filter.categoryId, page: '', ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)))
  }

  return (
    <div className="space-y-5">
      <SearchForm key={filter.search} initial={filter.search} placeholder={t('home.searchPlaceholder')} onSearch={(q) => update({ q })} />
      <div className="flex gap-2 overflow-x-auto pb-2">
        {[{ id: '', label: t('common.all') }, ...(categories.data ?? []).map((c) => ({ id: c.id, label: `${c.icon} ${localName(c)}` }))].map(({ id, label }) => (
          <button
            key={id} type="button" aria-pressed={filter.categoryId === id} onClick={() => update({ category: id })}
            className={cn('shrink-0 rounded-full border px-4 py-1.5 text-sm hover:bg-secondary',
              filter.categoryId === id && 'bg-primary text-primary-foreground hover:bg-primary')}
          >
            {label}
          </button>
        ))}
      </div>
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {rows.map((product) => <ProductCard key={product.id} product={product} showStore={!storeId} />)}
              </div>
            ) : <EmptyState text={t('product.none')} />}
            <Pager page={filter.page} count={count} onChange={(page) => update({ page: String(page) })} />
          </>
        )}
      </QueryView>
    </div>
  )
}
