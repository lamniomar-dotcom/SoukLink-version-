import i18n from '@/lib/i18n'
import { fr } from '@/locales/fr'

type ErrorKey = keyof typeof fr.errors

const POSTGRES_CODES: Record<string, ErrorKey> = { '23001': 'inUse', '23503': 'inUse', '23505': 'duplicate', '42501': 'NOT_ALLOWED' }

/** Finds the translation key for a database, authentication or network error. */
export function errorKey(error: unknown): ErrorKey {
  const { message = '', code = '', name = '' } = (error ?? {}) as { message?: string; code?: string; name?: string }
  if (message in fr.errors) return message as ErrorKey
  if (code in fr.errors) return code as ErrorKey
  if (POSTGRES_CODES[code]) return POSTGRES_CODES[code]
  if (name.startsWith('Storage') && /row-level security/i.test(message)) return 'UPLOAD_NOT_ALLOWED'
  if (name === 'AuthRetryableFetchError' || /failed to fetch|networkerror/i.test(message)) return 'network'
  return 'generic'
}

export const errorText = (error: unknown): string => i18n.t(`errors.${errorKey(error)}`)
