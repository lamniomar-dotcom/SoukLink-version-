import { useTranslation } from 'react-i18next'
import { ProductBrowser } from '@/components/ProductBrowser'

export function ProductsPage() {
  const { t } = useTranslation()
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t('nav.products')}</h1>
      <ProductBrowser />
    </div>
  )
}
