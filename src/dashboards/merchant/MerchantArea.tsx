import { useTranslation } from 'react-i18next'
import { Outlet, useOutletContext } from 'react-router'
import { ErrorState, Loading } from '@/components/states'
import { Button } from '@/components/ui/button'
import { useAction } from '@/hooks/useAction'
import { useMyStore } from '@/hooks/useMyStore'
import { resubmitStore } from '@/services/stores'
import type { Store } from '@/types'
import { StoreForm } from './StoreForm'

/** Loads the merchant's store for every merchant page, or asks to create it first. */
export function MerchantArea() {
  const { t } = useTranslation()
  const { data: store, error, refetch } = useMyStore()
  const resubmit = useAction(resubmitStore, { refresh: [['my-store']], success: t('common.saved') })

  if (store === undefined) return error ? <ErrorState error={error} onRetry={() => void refetch()} /> : <Loading />
  if (!store) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="text-2xl font-bold">{t('merchant.createTitle')}</h1>
        <p>{t('merchant.createText')}</p>
        <StoreForm store={null} />
      </div>
    )
  }
  return (
    <div className="space-y-6">
      {store.status !== 'approved' && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-100 p-4 text-sm text-amber-900">
          {t(`merchant.${store.status}`)}
          {store.status === 'rejected' && (
            <Button size="sm" disabled={resubmit.isPending} onClick={() => resubmit.mutate()}>{t('merchant.resubmit')}</Button>
          )}
        </div>
      )}
      <Outlet context={store} />
    </div>
  )
}

export const useStoreContext = () => useOutletContext<Store>()
