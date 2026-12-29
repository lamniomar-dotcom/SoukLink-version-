import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Picture } from '@/components/Picture'
import { QuantityPicker } from '@/components/QuantityPicker'
import { EmptyState, QueryView } from '@/components/states'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAction } from '@/hooks/useAction'
import { useCart } from '@/hooks/useCart'
import { setCartQuantity } from '@/services/cart'
import type { Cart, CartItem } from '@/types'
import { cartProblem, cartTotals, isItemAvailable, roundMoney } from '@/utils/cart'
import { formatPrice, localName } from '@/utils/format'

function CartRow({ item }: { item: CartItem }) {
  const { t } = useTranslation()
  const change = useAction((quantity: number) => setCartQuantity(item.product_id, quantity), { refresh: [['cart']] })
  const { product } = item
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-xl border p-3">
      <Picture src={product?.image_url ?? null} fallback="🥬" className="size-16 rounded-lg text-2xl" />
      <div className="min-w-32 flex-1">
        <p className="font-medium">{product ? localName(product) : t('product.unavailable')}</p>
        {product && <p className="text-sm text-muted-foreground">{formatPrice(product.price)} / {product.unit}</p>}
        {!isItemAvailable(item) && (
          <p className="text-sm text-destructive">
            {product?.is_active && product.stock > 0 ? t('product.lowStock', { count: product.stock }) : t('product.unavailable')}
          </p>
        )}
      </div>
      {product && <QuantityPicker value={item.quantity} max={Math.min(product.stock, 999)} disabled={change.isPending} onChange={(quantity) => change.mutate(quantity)} />}
      {product && <p className="min-w-24 text-end font-semibold">{formatPrice(roundMoney(product.price * item.quantity))}</p>}
      <Button variant="ghost" size="icon" aria-label={t('cart.remove')} disabled={change.isPending} onClick={() => change.mutate(0)}><Trash2 /></Button>
    </li>
  )
}

function CartContent({ cart }: { cart: Cart }) {
  const { t } = useTranslation()
  const { subtotal } = cartTotals(cart, 'pickup')
  const problem = cartProblem(cart)
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-3">
        {cart.store && <p>{t('cart.from')} <Link to={`/stores/${cart.store_id}`} className="font-medium text-primary underline">{cart.store.name}</Link></p>}
        <ul className="space-y-3">{cart.items.map((item) => <CartRow key={item.id} item={item} />)}</ul>
      </div>
      <aside className="space-y-4 rounded-xl border p-5">
        <p className="flex justify-between font-bold"><span>{t('cart.subtotal')}</span><span>{formatPrice(subtotal)}</span></p>
        {problem ? (
          <p role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            {problem === 'closed' ? t('cart.storeClosed')
              : problem === 'items' ? t('cart.fixItems')
              : t('cart.missing', { amount: formatPrice(roundMoney((cart.store?.min_order ?? 0) - subtotal)) })}
          </p>
        ) : <Link to="/checkout" className={buttonVariants({ className: 'w-full' })}>{t('cart.checkout')}</Link>}
      </aside>
    </div>
  )
}

export function EmptyCart() {
  const { t } = useTranslation()
  return <EmptyState text={t('cart.empty')}><Link to="/products" className={buttonVariants()}>{t('cart.explore')}</Link></EmptyState>
}

export function CartPage() {
  const { t } = useTranslation()
  const query = useCart()
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t('cart.title')}</h1>
      <QueryView query={query}>{(cart) => cart?.items.length ? <CartContent cart={cart} /> : <EmptyCart />}</QueryView>
    </div>
  )
}
