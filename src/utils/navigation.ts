import type { Role } from '@/types'

export const homeOf = (role: Role) => (role === 'customer' ? '/' : `/${role}`)

/** Accepts only a path inside the app, so a crafted link cannot redirect elsewhere after login. */
export function safePath(value: unknown): string | null {
  return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : null
}

/** Reads the zero-based `page` parameter, ignoring invalid values. */
export function pageParam(params: URLSearchParams): number {
  const page = Number(params.get('page'))
  return Number.isSafeInteger(page) && page > 0 ? page : 0
}
