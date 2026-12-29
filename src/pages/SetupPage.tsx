import { useTranslation } from 'react-i18next'
import { LanguageButton } from '@/components/LanguageButton'

/** Shown until the Supabase URL and public key are configured. */
export function SetupPage() {
  const { t } = useTranslation()
  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-20">
      <LanguageButton />
      <h1 className="text-2xl font-bold text-primary">{t('setup.title')}</h1>
      <p>{t('setup.text')}</p>
      <ol className="list-inside list-decimal space-y-2">
        <li>{t('setup.step1')}</li><li>{t('setup.step2')}</li><li>{t('setup.step3')}</li>
      </ol>
    </main>
  )
}
