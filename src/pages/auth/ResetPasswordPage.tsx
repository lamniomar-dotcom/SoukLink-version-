import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { Field } from '@/components/form'
import { Loading } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { supabase } from '@/lib/supabase'
import { newPassword } from '@/utils/validation'
import { AuthCard } from './AuthCard'

const schema = z.object({ password: newPassword })

/** Opened from the reset e-mail: Supabase signs the person in from the link. */
export function ResetPasswordPage() {
  const { t } = useTranslation()
  const { userId, loading } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema), defaultValues: { password: '' },
  })
  const change = useAction(
    async ({ password }: z.infer<typeof schema>) => {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
    },
    { success: t('auth.passwordChanged'), onSuccess: () => void navigate('/', { replace: true }) },
  )

  if (loading) return <Loading />
  return (
    <AuthCard title={t('auth.resetTitle')}>
      {userId ? (
        <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => change.mutate(values))}>
          <Field label={t('auth.newPassword')} error={errors.password?.message} hint={t('validation.password')}>
            <Input type="password" dir="ltr" autoComplete="new-password" {...register('password')} />
          </Field>
          <Button type="submit" disabled={change.isPending}>{t('common.save')}</Button>
        </form>
      ) : (
        <>
          <p role="alert">{t('auth.linkInvalid')}</p>
          <Link to="/forgot-password" className="text-primary underline">{t('auth.sendLink')}</Link>
        </>
      )}
    </AuthCard>
  )
}
