import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Picture } from '@/components/Picture'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { useMyStore } from '@/hooks/useMyStore'
import { IMAGE_TYPES, uploadImage } from '@/services/media'

interface Props {
  value: string | null
  fallback: string
  onChange: (url: string | null) => void
  onBusy: (busy: boolean) => void
}

export function ImageField({ value, fallback, onChange, onBusy }: Props) {
  const { t } = useTranslation()
  const { userId } = useAuth()
  // The storage policy enforces this too: images are public, so the store must be approved first.
  const locked = useMyStore().data?.status !== 'approved'
  const input = useRef<HTMLInputElement>(null)
  const upload = useAction(async (file: File) => {
    onBusy(true)
    try {
      return await uploadImage(userId!, file)
    } finally {
      onBusy(false)
    }
  }, { onSuccess: onChange })
  return (
    <div className="flex items-center gap-4">
      <Picture src={value} fallback={fallback} className="size-20 shrink-0 rounded-lg text-3xl" />
      <div className="space-y-2">
        <input
          ref={input} type="file" accept={IMAGE_TYPES} className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) upload.mutate(file)
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={locked || upload.isPending} onClick={() => input.current?.click()}>
            {upload.isPending ? t('common.uploading') : t('common.image')}
          </Button>
          {value && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>{t('common.delete')}</Button>}
        </div>
        <p className="text-xs text-muted-foreground">{locked ? t('merchant.imageLocked') : t('common.imageHint')}</p>
      </div>
    </div>
  )
}
