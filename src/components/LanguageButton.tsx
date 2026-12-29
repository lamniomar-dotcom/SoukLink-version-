import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

export function LanguageButton() {
  const { t, i18n } = useTranslation()
  const next = i18n.language === 'ar' ? 'fr' : 'ar'
  return (
    <Button variant="ghost" size="sm" lang={next} onClick={() => void i18n.changeLanguage(next)}>
      {t('nav.switchLanguage')}
    </Button>
  )
}
