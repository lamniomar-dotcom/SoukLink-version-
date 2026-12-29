import { supabase } from '@/lib/supabase'
import { run } from './query'

const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
export const IMAGE_TYPES = Object.keys(EXTENSIONS).join(',')

/** Uploads a merchant image and returns its public URL. */
export async function uploadImage(userId: string, file: File): Promise<string> {
  const extension = EXTENSIONS[file.type]
  if (!extension || file.size > 5 * 1024 * 1024) throw new Error('INVALID_IMAGE')
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  await run(supabase.storage.from('store-media').upload(path, file, { contentType: file.type }))
  return supabase.storage.from('store-media').getPublicUrl(path).data.publicUrl
}
