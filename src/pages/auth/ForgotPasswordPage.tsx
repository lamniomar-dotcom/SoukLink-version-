import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAction } from '@/hooks/useAction'
import { supabase } from '@/lib/supabase'
import { emailAddress } from '@/utils/validation'
import { AuthCard } from './AuthCard'

const schema = z.object({ email: emailAddress })

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema), defaultValues: { email: '' },
  })
  const send = useAction(async ({ email }: z.infer<typeof schema>) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw error
  })

  return (
    <AuthCard title={t('auth.forgotTitle')}>
      {send.isSuccess ? <p role="status">{t('auth.linkSent')}</p> : (
        <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => send.mutate(values))}>
          <Field label={t('common.email')} error={errors.email?.message}>
            <Input type="email" dir="ltr" autoComplete="email" {...register('email')} />
          </Field>
          <Button type="submit" disabled={send.isPending}>{t('auth.sendLink')}</Button>
        </form>
      )}
    </AuthCard>
  )
}
