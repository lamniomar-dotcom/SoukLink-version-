import type { Page } from '@/types'

export const PAGE_SIZE = 24

interface Result {
  data: unknown
  error: unknown
  count?: number | null
}

/** Awaits a Supabase request and throws its error so React Query can handle it. */
export async function run<T>(request: PromiseLike<Result>): Promise<T> {
  const { data, error } = await request
  if (error) throw error
  return data as T
}

export async function runPage<T>(request: PromiseLike<Result>): Promise<Page<T>> {
  const { data, error, count } = await request
  if (error) throw error
  return { rows: data as T[], count: count ?? 0 }
}

/** First and last row of a zero-based page, for `.range()`. */
export function pageRange(page: number): [number, number] {
  return [page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1]
}

/** Removes characters that have a meaning in PostgREST filters or LIKE patterns. */
export function cleanSearch(text: string): string {
  return text.replace(/[%_*,()"'\\:]/g, ' ').replace(/\s+/g, ' ').trim()
}
