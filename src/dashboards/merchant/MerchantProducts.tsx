import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pager } from '@/components/Pager'
import { Picture } from '@/components/Picture'
import { SearchForm } from '@/components/SearchForm'
import { EmptyState, QueryView } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAction } from '@/hooks/useAction'
import { useCategories } from '@/hooks/useCategories'
import { deleteProduct, listMyProducts } from '@/services/products'
import type { Product } from '@/types'
import { formatPrice, localName } from '@/utils/format'
import { useStoreContext } from './MerchantArea'
import { ProductForm } from './ProductForm'

export function MerchantProducts() {
  const { t } = useTranslation()
  const store = useStoreContext()
  const categories = useCategories()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const query = useQuery({ queryKey: ['my-products', store.id, search, page], queryFn: () => listMyProducts(store.id, search, page) })
  const remove = useAction(deleteProduct, {
    refresh: [['my-products'], ['inventory'], ['products'], ['merchant-stats']], onSuccess: () => setDeleting(null),
  })
  const title = editing === 'new' ? t('merchant.newProduct') : t('merchant.editProduct')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('nav.products')}</h1>
        <Button disabled={!categories.data} onClick={() => setEditing('new')}><Plus aria-hidden />{t('merchant.newProduct')}</Button>
      </div>
      <SearchForm placeholder={t('common.search')} onSearch={(text) => { setSearch(text); setPage(0) }} />
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <ul className="divide-y rounded-xl border bg-card">
                {rows.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 p-3">
                    <Picture src={product.image_url} fallback="🥬" className="size-14 shrink-0 rounded-lg text-2xl" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{localName(product)}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatPrice(product.price)} / {product.unit} · {t('merchant.stock')} : {product.stock}
                        {!product.is_active && ` · ${t('merchant.hidden')}`}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={t('common.edit')} disabled={!categories.data} onClick={() => setEditing(product)}><Pencil /></Button>
                    <Button variant="ghost" size="icon" aria-label={t('common.delete')} onClick={() => setDeleting(product)}><Trash2 /></Button>
                  </li>
                ))}
              </ul>
            ) : <EmptyState text={t('product.none')} />}
            <Pager page={page} count={count} onChange={setPage} />
          </>
        )}
      </QueryView>
      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="sr-only">{title}</DialogDescription>
          </DialogHeader>
          {editing && <ProductForm storeId={store.id} product={editing === 'new' ? null : editing} categories={categories.data ?? []} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleting !== null} title={t('common.confirmDelete')} text={deleting ? localName(deleting) : undefined} action={t('common.delete')}
        destructive pending={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting.id)} onClose={() => setDeleting(null)}
      />
    </div>
  )
}
