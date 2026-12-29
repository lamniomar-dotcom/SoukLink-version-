import { Link } from 'react-router'
import { AddToCartButton } from '@/components/AddToCartButton'
import { Picture } from '@/components/Picture'
import type { ProductWithStore } from '@/types'
import { formatPrice, localName } from '@/utils/format'

export function ProductCard({ product, showStore = true }: { product: ProductWithStore; showStore?: boolean }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <Link to={`/products/${product.id}`} className="flex-1 hover:underline">
        <Picture src={product.image_url} fallback="🥬" className="aspect-[4/3] w-full" />
        <h3 className="px-3 pt-3 font-medium">{localName(product)}</h3>
      </Link>
      <div className="space-y-2 p-3 pt-1">
        {showStore && (
          <Link to={`/stores/${product.store.id}`} className="block truncate text-sm text-muted-foreground hover:underline">
            {product.store.name} · {product.store.city}
          </Link>
        )}
        <p><strong className="text-primary">{formatPrice(product.price)}</strong> <span className="text-sm text-muted-foreground">/ {product.unit}</span></p>
        <AddToCartButton product={product} storeOpen={product.store.is_open} className="w-full" />
      </div>
    </article>
  )
}
