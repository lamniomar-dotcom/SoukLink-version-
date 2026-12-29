import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { Checkbox, Field } from '@/components/form'
import { ImageField } from '@/components/ImageField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { createStore, updateStore } from '@/services/stores'
import type { Store } from '@/types'
import { moneyText, optionalText, phoneNumber, requiredText, toNumber } from '@/utils/validation'

const schema = z.object({
  name: requiredText(100), description: optionalText(1000), city: requiredText(80), address: requiredText(250, 3),
  phone: phoneNumber, image_url: z.string().nullable(), delivery_enabled: z.boolean(), pickup_enabled: z.boolean(),
  delivery_fee: moneyText(0, 10_000), min_order: moneyText(0, 100_000),
}).refine((v) => v.delivery_enabled || v.pickup_enabled, { path: ['pickup_enabled'], message: 'fulfillment' })

export function StoreForm({ store }: { store: Store | null }) {
  const { t } = useTranslation()
  const { userId, profile } = useAuth()
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: store?.name ?? '', description: store?.description ?? '', city: store?.city ?? '',
      address: store?.address ?? '', phone: store?.phone ?? profile?.phone ?? '', image_url: store?.image_url ?? null,
      delivery_enabled: store?.delivery_enabled ?? true, pickup_enabled: store?.pickup_enabled ?? true,
      delivery_fee: String(store?.delivery_fee ?? 0), min_order: String(store?.min_order ?? 0),
    },
  })
  const save = useAction(async (values: z.infer<typeof schema>) => {
    const input = { ...values, delivery_fee: toNumber(values.delivery_fee), min_order: toNumber(values.min_order) }
    if (store) await updateStore(store.id, input)
    else await createStore(userId!, input)
  }, { refresh: [['my-store'], ['store'], ['stores']], success: t('common.saved') })

  return (
    <form noValidate className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <div className="sm:col-span-2">
        <ImageField value={watch('image_url')} fallback="🏪" onBusy={setUploading} onChange={(url) => setValue('image_url', url)} />
      </div>
      <Field label={t('merchant.storeName')} error={errors.name?.message}><Input {...register('name')} /></Field>
      <Field label={t('common.phone')} error={errors.phone?.message}><Input type="tel" dir="ltr" {...register('phone')} /></Field>
      <Field label={t('merchant.address')} error={errors.address?.message}><Input {...register('address')} /></Field>
      <Field label={t('common.city')} error={errors.city?.message}><Input {...register('city')} /></Field>
      <Field label={t('merchant.description')} error={errors.description?.message} className="sm:col-span-2"><Textarea {...register('description')} /></Field>
      <Field label={t('merchant.deliveryFee')} error={errors.delivery_fee?.message}><Input inputMode="decimal" dir="ltr" {...register('delivery_fee')} /></Field>
      <Field label={t('merchant.minOrder')} error={errors.min_order?.message}><Input inputMode="decimal" dir="ltr" {...register('min_order')} /></Field>
      <div className="space-y-2 sm:col-span-2">
        <Checkbox label={t('merchant.offersDelivery')} {...register('delivery_enabled')} />
        <Checkbox label={t('merchant.offersPickup')} {...register('pickup_enabled')} />
        {errors.pickup_enabled && <p role="alert" className="text-xs text-destructive">{t('validation.fulfillment')}</p>}
      </div>
      <Button type="submit" className="justify-self-start" disabled={save.isPending || uploading}>
        {store ? t('common.save') : t('merchant.create')}
      </Button>
    </form>
  )
}
