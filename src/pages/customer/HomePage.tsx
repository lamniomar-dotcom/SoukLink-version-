import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { ProductCard } from '@/components/ProductCard'
import { SearchForm } from '@/components/SearchForm'
import { EmptyState, QueryView } from '@/components/states'
import { StoreCard } from '@/components/StoreCard'
import { buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useCategories } from '@/hooks/useCategories'
import { listProducts } from '@/services/products'
import { listStores } from '@/services/stores'
import { localName } from '@/utils/format'

function SectionTitle({ title, to }: { title: string; to: string }) {
  const { t } = useTranslation()
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-xl font-bold">{title}</h2>
      <Link to={to} className="shrink-0 text-sm text-primary underline">{t('home.seeAll')}</Link>
    </div>
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const { userId } = useAuth()
  const navigate = useNavigate()
  const categories = useCategories()
  const stores = useQuery({ queryKey: ['stores', '', '', 0], queryFn: () => listStores({}) })
  const products = useQuery({ queryKey: ['products', {}], queryFn: () => listProducts({}) })

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 sm:py-16">
        <h1 className="max-w-xl text-3xl font-bold sm:text-4xl">{t('home.title')}</h1>
        <p className="mt-3 mb-6 max-w-xl opacity-90">{t('home.subtitle')}</p>
        <div className="max-w-xl">
          <SearchForm
            placeholder={t('home.searchPlaceholder')}
            onSearch={(text) => void navigate(`/products?${new URLSearchParams({ q: text })}`)}
          />
        </div>
      </section>

      <section>
        <SectionTitle title={t('home.categories')} to="/products" />
        <QueryView query={categories}>
          {(rows) => (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {rows.map((category) => (
                <Link key={category.id} to={`/products?category=${category.id}`} className="flex items-center gap-3 rounded-xl border p-3 text-sm font-medium hover:bg-secondary">
                  <span className="text-2xl" aria-hidden>{category.icon}</span>{localName(category)}
                </Link>
              ))}
            </div>
          )}
        </QueryView>
      </section>

      <section>
        <SectionTitle title={t('home.stores')} to="/stores" />
        <QueryView query={stores}>
          {({ rows }) => rows.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rows.slice(0, 6).map((store) => <StoreCard key={store.id} store={store} />)}
            </div>
          ) : <EmptyState text={t('store.none')} />}
        </QueryView>
      </section>

      <section>
        <SectionTitle title={t('home.latest')} to="/products" />
        <QueryView query={products}>
          {({ rows }) => rows.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {rows.slice(0, 8).map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : <EmptyState text={t('product.none')} />}
        </QueryView>
      </section>

      {!userId && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-secondary p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-primary">{t('home.merchantTitle')}</h2>
            <p>{t('home.merchantText')}</p>
          </div>
          <Link to="/register?role=merchant" className={buttonVariants()}>{t('home.merchantAction')}</Link>
        </section>
      )}
    </div>
  )
}
