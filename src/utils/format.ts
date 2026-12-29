import i18n from '@/lib/i18n'

const locale = () => (i18n.language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA')

export function formatPrice(amount: number): string {
  const value = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
  return `${value} ${i18n.language === 'ar' ? 'درهم' : 'DH'}`
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

/** Picks the Arabic name when the interface is in Arabic and one exists. */
export function localName(item: { name_fr: string; name_ar: string | null }): string {
  return (i18n.language === 'ar' && item.name_ar) || item.name_fr
}
