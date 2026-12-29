import { useTranslation } from 'react-i18next'
import { OrderList } from '@/components/OrderList'
import { useAuth } from '@/contexts/auth'

export function OrdersPage() {
  const { t } = useTranslation()
  const { userId } = useAuth()
  return <OrderList title={t('nav.orders')} basePath="/orders" show="store" customerId={userId!} />
}
