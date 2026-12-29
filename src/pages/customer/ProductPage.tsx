import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { AddToCartButton } from '@/components/AddToCartButton'
import { Picture } from '@/components/Picture'
import { QuantityPicker } from '@/components/QuantityPicker'
import { EmptyState, QueryView } from '@/components/states'
import { getProduct } from '@/services/products'
import type { ProductWithStore } from '@/types'
import { formatPrice, localName } from '@/utils/format'

function ProductDetails({ product }: { product: ProductWithStore }) {
  const { t } = useTranslation()
  const [quantity, setQuantity] = useState(1)
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Picture src={product.image_url} fallback="🥬" className="aspect-[4/3] w-full rounded-2xl" />
      <div className="space-y-4">
        <h1 className="text-2xl font-bold sm:text-3xl">{localName(product)}</h1>
        <p className="text-2xl font-bold text-primary">
          {formatPrice(product.price)} <span className="text-base font-normal text-muted-foreground">/ {product.unit}</span>
        </p>
        <p className="text-sm">
          {product.stock < 1 ? t('product.outOfStock')
            : product.stock <= 5 ? t('product.lowStock', { count: product.stock }) : t('product.inStock')}
        </p>
        <p>{t('product.soldBy')} <Link to={`/stores/${product.store.id}`} className="font-medium text-primary underline">{product.store.name}</Link>, {product.store.city}</p>
        {product.description && <p className="whitespace-pre-line text-muted-foreground">{product.description}</p>}
        {product.stock > 0 && <QuantityPicker value={quantity} max={Math.min(product.stock, 999)} onChange={setQuantity} />}
        <AddToCartButton product={product} storeOpen={product.store.is_open} quantity={quantity} />
      </div>
    </div>
  )
}

export function ProductPage() {
  const { t } = useTranslation()
  const id = useParams().id!
  const query = useQuery({ queryKey: ['product', id], queryFn: () => getProduct(id) })
  return (
    <QueryView query={query}>
      {(product) => product ? <ProductDetails key={product.id} product={product} /> : <EmptyState text={t('product.notFound')} />}
    </QueryView>
  )
}
