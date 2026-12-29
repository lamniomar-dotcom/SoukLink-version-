import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Pager } from '@/components/Pager'
import { EmptyState, QueryView } from '@/components/states'
import { StoreCard } from '@/components/StoreCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { listStores } from '@/services/stores'
import { pageParam } from '@/utils/navigation'

export function StoresPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const city = params.get('city') ?? ''
  const page = pageParam(params)
  const query = useQuery({ queryKey: ['stores', search, city, page], queryFn: () => listStores({ search, city, page }) })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('nav.stores')}</h1>
      <form
        key={params.toString()} role="search" className="grid gap-2 sm:grid-cols-[1fr_14rem_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          setParams({ q: String(form.get('q')).trim(), city: String(form.get('city')).trim() })
        }}
      >
        <Input name="q" type="search" defaultValue={search} placeholder={t('store.searchPlaceholder')} aria-label={t('store.searchPlaceholder')} />
        <Input name="city" defaultValue={city} placeholder={t('common.city')} aria-label={t('common.city')} />
        <Button type="submit"><Search aria-hidden />{t('common.search')}</Button>
      </form>
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((store) => <StoreCard key={store.id} store={store} />)}
              </div>
            ) : <EmptyState text={t('store.none')} />}
            <Pager page={page} count={count} onChange={(next) => setParams({ q: search, city, page: String(next) })} />
          </>
        )}
      </QueryView>
    </div>
  )
}
