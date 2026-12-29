import { useState } from 'react'
import { cn } from '@/lib/utils'

/** An image with an emoji fallback when there is none or it fails to load. */
export function Picture({ src, fallback, className }: { src: string | null; fallback: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (!src || failed === src) {
    return <div aria-hidden className={cn('flex items-center justify-center bg-secondary text-5xl', className)}>{fallback}</div>
  }
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(src)} className={cn('object-cover', className)} />
}
