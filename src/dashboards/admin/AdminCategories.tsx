import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Field } from '@/components/form'
import { QueryView } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useAction } from '@/hooks/useAction'
import { useCategories } from '@/hooks/useCategories'
import { createCategory, deleteCategory, updateCategory } from '@/services/admin'
import type { Category } from '@/types'
import { localName } from '@/utils/format'
import { integerText, requiredText } from '@/utils/validation'

const schema = z.object({
  name_fr: requiredText(80), name_ar: requiredText(80), slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug'),
  icon: requiredText(16, 1), sort_order: integerText,
})

function CategoryForm({ category, onDone }: { category: Category | null; onDone: () => void }) {
  const { t } = useTranslation()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name_fr: category?.name_fr ?? '', name_ar: category?.name_ar ?? '', slug: category?.slug ?? '',
      icon: category?.icon ?? '🛒', sort_order: String(category?.sort_order ?? 0),
    },
  })
  const save = useAction(async (values: z.infer<typeof schema>) => {
    const input = { ...values, sort_order: Number(values.sort_order) }
    if (category) await updateCategory(category.id, input)
    else await createCategory(input)
  }, { refresh: [['categories']], success: t('common.saved'), onSuccess: onDone })
  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <Field label={t('merchant.nameFr')} error={errors.name_fr?.message}><Input lang="fr" {...register('name_fr')} /></Field>
      <Field label={t('merchant.nameAr')} error={errors.name_ar?.message}><Input lang="ar" dir="rtl" {...register('name_ar')} /></Field>
      <Field label={t('admin.slug')} error={errors.slug?.message}><Input dir="ltr" {...register('slug')} /></Field>
      <Field label={t('admin.icon')} error={errors.icon?.message}><Input {...register('icon')} /></Field>
      <Field label={t('admin.order')} error={errors.sort_order?.message}><Input inputMode="numeric" dir="ltr" {...register('sort_order')} /></Field>
      <Button type="submit" className="sm:col-span-2" disabled={save.isPending}>{t('common.save')}</Button>
    </form>
  )
}

export function AdminCategories() {
  const { t } = useTranslation()
  const query = useCategories()
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const remove = useAction(deleteCategory, { refresh: [['categories']], onSuccess: () => setDeleting(null) })
  const title = editing === 'new' ? t('admin.newCategory') : t('admin.editCategory')
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('nav.categories')}</h1>
        <Button onClick={() => setEditing('new')}><Plus aria-hidden />{t('admin.newCategory')}</Button>
      </div>
      <QueryView query={query}>
        {(rows) => (
          <ul className="divide-y rounded-xl border bg-card">
            {rows.map((category) => (
              <li key={category.id} className="flex items-center gap-3 p-3">
                <span className="text-2xl" aria-hidden>{category.icon}</span>
                <span className="flex-1">{category.name_fr} · <span lang="ar">{category.name_ar}</span></span>
                <Button variant="ghost" size="icon" aria-label={t('common.edit')} onClick={() => setEditing(category)}><Pencil /></Button>
                <Button variant="ghost" size="icon" aria-label={t('common.delete')} onClick={() => setDeleting(category)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription className="sr-only">{title}</DialogDescription></DialogHeader>
          {editing && <CategoryForm category={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleting !== null} title={t('common.confirmDelete')} text={deleting ? localName(deleting) : undefined} action={t('common.delete')}
        destructive pending={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting.id)} onClose={() => setDeleting(null)}
      />
    </div>
  )
}
