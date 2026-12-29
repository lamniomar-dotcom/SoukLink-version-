import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { createAddress } from '@/services/account'
import type { Address } from '@/types'
import { optionalText, phoneNumber, requiredText } from '@/utils/validation'

const schema = z.object({
  label: optionalText(50), recipient: requiredText(120), phone: phoneNumber, street: requiredText(250, 3), city: requiredText(80),
})

export function AddressForm({ onSaved, onCancel }: { onSaved: (address: Address) => void; onCancel?: () => void }) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { label: '', recipient: profile?.full_name ?? '', phone: profile?.phone ?? '', street: '', city: '' },
  })
  const save = useAction(createAddress, { refresh: [['addresses']], onSuccess: onSaved })
  return (
    <form noValidate className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <Field label={t('checkout.recipient')} error={errors.recipient?.message}><Input autoComplete="name" {...register('recipient')} /></Field>
      <Field label={t('common.phone')} error={errors.phone?.message}><Input type="tel" dir="ltr" autoComplete="tel" {...register('phone')} /></Field>
      <Field label={t('checkout.street')} error={errors.street?.message} className="sm:col-span-2"><Input autoComplete="street-address" {...register('street')} /></Field>
      <Field label={t('common.city')} error={errors.city?.message}><Input autoComplete="address-level2" {...register('city')} /></Field>
      <Field label={t('checkout.label')} error={errors.label?.message}><Input {...register('label')} /></Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={save.isPending}>{t('common.save')}</Button>
        {onCancel && <Button variant="outline" type="button" onClick={onCancel}>{t('common.cancel')}</Button>}
      </div>
    </form>
  )
}
