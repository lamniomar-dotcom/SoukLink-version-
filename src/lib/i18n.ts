import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { ar } from '@/locales/ar'
import { fr, type Translation } from '@/locales/fr'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: Translation }
  }
}

const STORAGE_KEY = 'souklink-language'

function applyLanguage(language: string) {
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
}

i18n.on('languageChanged', (language) => {
  localStorage.setItem(STORAGE_KEY, language)
  applyLanguage(language)
})

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, ar: { translation: ar } },
  lng: localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'fr',
  fallbackLng: 'fr',
  interpolation: { escapeValue: false }, // React already escapes
})

export default i18n
