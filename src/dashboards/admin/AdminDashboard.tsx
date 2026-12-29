import { useQuery } from '@tanstack/react-query'
import { Banknote, ClipboardList, Hourglass, Store, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { QueryView } from '@/components/states'
import { SalesChart, StatTile, TopProducts } from '@/components/Stats'
import { getAdminStats } from '@/services/admin'
import { formatPrice } from '@/utils/format'

export function AdminDashboard() {
  const { t } = useTranslation()
  const query = useQuery({ queryKey: ['admin-stats'], queryFn: getAdminStats })
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('nav.dashboard')}</h1>
      <QueryView query={query}>
        {(stats) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatTile icon={Banknote} label={t('admin.revenue')} value={formatPrice(stats.revenue)} />
              <StatTile icon={ClipboardList} label={t('merchant.orders')} value={stats.orders} />
              <StatTile icon={Hourglass} label={t('admin.pendingStores')} value={stats.pending_stores} />
              <StatTile icon={Store} label={t('admin.activeStores')} value={stats.stores} />
              <StatTile icon={Users} label={t('admin.customers')} value={stats.customers} />
              <StatTile icon={Users} label={t('admin.merchants')} value={stats.merchants} />
            </div>
            <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
              <SalesChart daily={stats.daily} />
              <TopProducts products={stats.top_products} />
            </div>
          </>
        )}
      </QueryView>
    </div>
  )
}
