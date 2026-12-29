import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ChoiceCard, Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { supabase } from '@/lib/supabase'
import { homeOf } from '@/utils/navigation'
import { emailAddress, newPassword, phoneNumber, requiredText } from '@/utils/validation'
import { AuthCard } from './AuthCard'

const schema = z.object({
  role: z.enum(['customer', 'merchant']),
  full_name: requiredText(120),
  phone: phoneNumber,
  email: emailAddress,
  password: newPassword,
})

export function RegisterPage() {
  const { t, i18n } = useTranslation()
  const { profile } = useAuth()
  const [params] = useSearchParams()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      role: (params.get('role') === 'merchant' ? 'merchant' : 'customer') as 'customer' | 'merchant',
      full_name: '', phone: '', email: '', password: '',
    },
  })
  const signUp = useAction(async ({ email, password, ...metadata }: z.infer<typeof schema>) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // The database accepts only customer or merchant here, whatever is sent.
        data: { ...metadata, language: i18n.language },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    if (error) throw error
  })

  if (profile) return <Navigate to={homeOf(profile.role)} replace />
  if (signUp.isSuccess) {
    return (
      <AuthCard title={t('auth.registerTitle')}>
        <MailCheck className="size-10 text-fresh" aria-hidden />
        <p role="status">{t('auth.checkEmail')}</p>
        <Link to="/login" className="text-primary underline">{t('nav.login')}</Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t('auth.registerTitle')}>
      <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => signUp.mutate(values))}>
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">{t('auth.iAm')}</legend>
          <ChoiceCard title={t('auth.customer')} hint={t('auth.customerHint')} value="customer" {...register('role')} />
          <ChoiceCard title={t('auth.merchant')} hint={t('auth.merchantHint')} value="merchant" {...register('role')} />
        </fieldset>
        <Field label={t('auth.fullName')} error={errors.full_name?.message}>
          <Input autoComplete="name" {...register('full_name')} />
        </Field>
        <Field label={t('common.phone')} error={errors.phone?.message}>
          <Input type="tel" dir="ltr" autoComplete="tel" {...register('phone')} />
        </Field>
        <Field label={t('common.email')} error={errors.email?.message}>
          <Input type="email" dir="ltr" autoComplete="email" {...register('email')} />
        </Field>
        <Field label={t('auth.password')} error={errors.password?.message} hint={t('validation.password')}>
          <Input type="password" dir="ltr" autoComplete="new-password" {...register('password')} />
        </Field>
        <Button type="submit" disabled={signUp.isPending}>{t('nav.register')}</Button>
      </form>
      <p className="text-sm">
        {t('auth.hasAccount')} <Link to="/login" className="text-primary underline">{t('nav.login')}</Link>
      </p>
    </AuthCard>
  )
}
