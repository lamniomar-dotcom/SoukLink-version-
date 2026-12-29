import { useTranslation } from 'react-i18next'
import { OrderList } from '@/components/OrderList'

export function AdminOrders() {
  const { t } = useTranslation()
  return <OrderList title={t('nav.storeOrders')} basePath="/admin/orders" show="both" />
}
