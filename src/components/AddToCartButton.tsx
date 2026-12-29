import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { addToCart } from '@/services/cart'
import type { Product } from '@/types'
import { errorKey } from '@/utils/errors'

interface Props {
  product: Pick<Product, 'id' | 'stock'>
  storeOpen: boolean
  quantity?: number
  className?: string
}

export function AddToCartButton({ product, storeOpen, quantity = 1, className }: Props) {
  const { t } = useTranslation()
  const { userId, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [askReplace, setAskReplace] = useState(false)
  const add = useAction((replace: boolean) => addToCart(product.id, quantity, replace), {
    refresh: [['cart']],
    success: t('product.added'),
    onSuccess: () => setAskReplace(false),
    onError: (error) => {
      if (errorKey(error) !== 'CART_OTHER_STORE') return false
      setAskReplace(true)
      return true
    },
  })

  // merchants and admins browse the catalogue but do not order
  if (profile && profile.role !== 'customer') return null
  const label = product.stock < 1 ? t('product.outOfStock') : storeOpen ? t('product.addToCart') : t('store.closed')
  return (
    <>
      <Button
        className={className} disabled={product.stock < 1 || !storeOpen || add.isPending}
        onClick={() => {
          if (userId) add.mutate(false)
          else void navigate('/login', { state: { from: location.pathname + location.search } })
        }}
      >
        <ShoppingCart aria-hidden />{label}
      </Button>
      <ConfirmDialog
        open={askReplace} title={t('cart.replaceTitle')} text={t('cart.replaceText')} action={t('cart.replaceAction')}
        pending={add.isPending} onConfirm={() => add.mutate(true)} onClose={() => setAskReplace(false)}
      />
    </>
  )
}
