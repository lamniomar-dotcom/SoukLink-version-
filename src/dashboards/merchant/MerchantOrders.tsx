import { useTranslation } from 'react-i18next'
import { OrderList } from '@/components/OrderList'
import { useStoreContext } from './MerchantArea'

export function MerchantOrders() {
  const { t } = useTranslation()
  const store = useStoreContext()
  return <OrderList title={t('nav.storeOrders')} basePath="/merchant/orders" show="customer" storeId={store.id} />
}
