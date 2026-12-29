import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { Checkbox, Field, Select } from '@/components/form'
import { ImageField } from '@/components/ImageField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAction } from '@/hooks/useAction'
import { createProduct, updateProduct } from '@/services/products'
import type { Category, Product } from '@/types'
import { localName } from '@/utils/format'
import { integerText, moneyText, optionalText, requiredText, toNumber } from '@/utils/validation'

const schema = z.object({
  name_fr: requiredText(120), name_ar: optionalText(120), description: optionalText(2000), category_id: z.uuid('required'),
  unit: requiredText(30, 1), price: moneyText(0.01, 100_000), stock: integerText, image_url: z.string().nullable(), is_active: z.boolean(),
})

interface Props {
  storeId: string
  product: Product | null
  categories: Category[]
  onDone: () => void
}

export function ProductForm({ storeId, product, categories, onDone }: Props) {
  const { t } = useTranslation()
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name_fr: product?.name_fr ?? '', name_ar: product?.name_ar ?? '', description: product?.description ?? '',
      category_id: product?.category_id ?? '', unit: product?.unit ?? 'kg', price: product ? String(product.price) : '',
      stock: String(product?.stock ?? 0), image_url: product?.image_url ?? null, is_active: product?.is_active ?? true,
    },
  })
  const save = useAction(async ({ stock, ...values }: z.infer<typeof schema>) => {
    const input = { ...values, name_ar: values.name_ar || null, price: toNumber(values.price) }
    if (product) await updateProduct(product.id, input)
    else await createProduct(storeId, input, Number(stock))
  }, {
    refresh: [['my-products'], ['inventory'], ['products'], ['product'], ['merchant-stats']],
    success: t('common.saved'), onSuccess: onDone,
  })

  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <div className="sm:col-span-2">
        <ImageField value={watch('image_url')} fallback="🥬" onBusy={setUploading} onChange={(url) => setValue('image_url', url)} />
      </div>
      <Field label={t('merchant.nameFr')} error={errors.name_fr?.message}><Input lang="fr" {...register('name_fr')} /></Field>
      <Field label={t('merchant.nameAr')} error={errors.name_ar?.message}><Input lang="ar" dir="rtl" {...register('name_ar')} /></Field>
      <Field label={t('merchant.category')} error={errors.category_id?.message}>
        <Select {...register('category_id')}>
          <option value="" />
          {categories.map((c) => <option key={c.id} value={c.id}>{localName(c)}</option>)}
        </Select>
      </Field>
      <Field label={t('merchant.unit')} error={errors.unit?.message}><Input {...register('unit')} /></Field>
      <Field label={t('merchant.price')} error={errors.price?.message}><Input inputMode="decimal" dir="ltr" {...register('price')} /></Field>
      {!product && <Field label={t('merchant.initialStock')} error={errors.stock?.message}><Input inputMode="numeric" dir="ltr" {...register('stock')} /></Field>}
      <Field label={t('merchant.description')} error={errors.description?.message} className="sm:col-span-2"><Textarea {...register('description')} /></Field>
      <Checkbox label={t('merchant.visible')} {...register('is_active')} />
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="outline" onClick={onDone}>{t('common.cancel')}</Button>
        <Button type="submit" disabled={save.isPending || uploading}>{t('common.save')}</Button>
      </div>
    </form>
  )
}
