import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { supabase } from '@/lib/supabase'
import { homeOf, safePath } from '@/utils/navigation'
import { emailAddress } from '@/utils/validation'
import { AuthCard } from './AuthCard'

const schema = z.object({ email: emailAddress, password: z.string().min(1, 'required') })

export function LoginPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const location = useLocation()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema), defaultValues: { email: '', password: '' },
  })
  const login = useAction(async (values: z.infer<typeof schema>) => {
    const { error } = await supabase.auth.signInWithPassword(values)
    if (error) throw error
  })

  const from = safePath((location.state as { from?: unknown } | null)?.from)
  if (profile) return <Navigate to={from ?? homeOf(profile.role)} replace />

  return (
    <AuthCard title={t('auth.loginTitle')}>
      <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => login.mutate(values))}>
        <Field label={t('common.email')} error={errors.email?.message}>
          <Input type="email" dir="ltr" autoComplete="email" {...register('email')} />
        </Field>
        <Field label={t('auth.password')} error={errors.password?.message}>
          <Input type="password" dir="ltr" autoComplete="current-password" {...register('password')} />
        </Field>
        <Button type="submit" disabled={login.isPending}>{t('nav.login')}</Button>
      </form>
      <Link to="/forgot-password" className="block text-sm text-primary underline">{t('auth.forgot')}</Link>
      <p className="text-sm">
        {t('auth.noAccount')}{' '}
        <Link to="/register" state={location.state} className="text-primary underline">{t('nav.register')}</Link>
      </p>
    </AuthCard>
  )
}
