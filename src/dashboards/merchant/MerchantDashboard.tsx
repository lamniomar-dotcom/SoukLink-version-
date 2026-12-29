import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Banknote, ClipboardList, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { QueryView } from '@/components/states'
import { SalesChart, StatTile, TopProducts } from '@/components/Stats'
import { getMerchantStats } from '@/services/orders'
import { formatPrice } from '@/utils/format'
import { useStoreContext } from './MerchantArea'

export function MerchantDashboard() {
  const { t } = useTranslation()
  const store = useStoreContext()
  const query = useQuery({ queryKey: ['merchant-stats'], queryFn: getMerchantStats })
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{store.name}</h1>
      <QueryView query={query}>
        {(stats) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatTile icon={Banknote} label={t('merchant.revenue')} value={formatPrice(stats.revenue)} />
              <StatTile icon={ClipboardList} label={t('merchant.orders')} value={stats.orders} />
              <StatTile icon={Clock} label={t('merchant.pendingOrders')} value={stats.pending_orders} />
              <StatTile icon={AlertTriangle} label={t('merchant.lowStock')} value={`${stats.low_stock} / ${stats.products}`} />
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
