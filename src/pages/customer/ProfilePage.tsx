import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { AddressForm } from '@/components/AddressForm'
import { Field } from '@/components/form'
import { QueryView } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { deleteAddress, listAddresses, updateProfile } from '@/services/account'
import type { Profile } from '@/types'
import { phoneNumber, requiredText } from '@/utils/validation'

const schema = z.object({ full_name: requiredText(120), phone: phoneNumber })

function PersonalForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema), defaultValues: { full_name: profile.full_name, phone: profile.phone ?? '' },
  })
  const save = useAction((values: z.infer<typeof schema>) => updateProfile(profile.id, values), {
    refresh: [['profile']], success: t('common.saved'),
  })
  return (
    <form noValidate className="grid gap-4 rounded-xl border p-5 sm:grid-cols-2" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <h2 className="text-lg font-semibold sm:col-span-2">{t('profile.personal')}</h2>
      <Field label={t('auth.fullName')} error={errors.full_name?.message}><Input autoComplete="name" {...register('full_name')} /></Field>
      <Field label={t('common.phone')} error={errors.phone?.message}><Input type="tel" dir="ltr" autoComplete="tel" {...register('phone')} /></Field>
      <Field label={t('common.email')} className="sm:col-span-2"><Input dir="ltr" value={profile.email ?? ''} readOnly disabled /></Field>
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>{t('common.save')}</Button>
    </form>
  )
}

function Addresses() {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const query = useQuery({ queryKey: ['addresses'], queryFn: listAddresses })
  const remove = useAction(deleteAddress, { refresh: [['addresses']] })
  return (
    <section className="space-y-3 rounded-xl border p-5">
      <h2 className="text-lg font-semibold">{t('profile.addresses')}</h2>
      <QueryView query={query}>
        {(rows) => rows.length ? (
          <ul className="divide-y">
            {rows.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="block font-medium">{a.label || a.recipient}</span>
                  {a.recipient}, {a.street}, {a.city} · <span dir="ltr">{a.phone}</span>
                </span>
                <Button variant="ghost" size="icon" aria-label={t('common.delete')} disabled={remove.isPending} onClick={() => remove.mutate(a.id)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted-foreground">{t('profile.noAddress')}</p>}
      </QueryView>
      {adding ? <AddressForm onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} />
        : <Button variant="outline" onClick={() => setAdding(true)}>{t('checkout.newAddress')}</Button>}
    </section>
  )
}

export function ProfilePage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  if (!profile) return null
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">{t('profile.title')}</h1>
      <PersonalForm profile={profile} />
      {profile.role === 'customer' && <Addresses />}
    </div>
  )
}
