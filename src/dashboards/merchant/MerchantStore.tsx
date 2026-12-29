import { useTranslation } from 'react-i18next'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAction } from '@/hooks/useAction'
import { updateStore } from '@/services/stores'
import { useStoreContext } from './MerchantArea'
import { StoreForm } from './StoreForm'

export function MerchantStore() {
  const { t } = useTranslation()
  const store = useStoreContext()
  const toggle = useAction(() => updateStore(store.id, { is_open: !store.is_open }), { refresh: [['my-store'], ['stores'], ['store']] })
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{t('nav.myStore')}</h1>
        <StatusBadge kind="store" status={store.status} />
      </div>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">{t('merchant.acceptOrders')}</h2>
          <p className="text-sm text-muted-foreground">{store.is_open ? t('merchant.openText') : t('merchant.closedText')}</p>
        </div>
        <Button variant="outline" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
          {store.is_open ? t('merchant.closeStore') : t('merchant.openStore')}
        </Button>
      </section>
      <h2 className="text-lg font-semibold">{t('merchant.settings')}</h2>
      <StoreForm store={store} />
    </div>
  )
}
