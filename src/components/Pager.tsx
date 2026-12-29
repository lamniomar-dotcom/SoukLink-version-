import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { PAGE_SIZE } from '@/services/query'

export function Pager({ page, count, onChange }: { page: number; count: number; onChange: (page: number) => void }) {
  const { t } = useTranslation()
  const total = Math.max(1, Math.ceil(count / PAGE_SIZE))
  if (total === 1 && page === 0) return null
  return (
    <div className="mt-6 flex items-center justify-center gap-3 text-sm">
      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onChange(page - 1)}>
        {t('common.previous')}
      </Button>
      <span>{t('common.page', { page: page + 1, total })}</span>
      <Button variant="outline" size="sm" disabled={page + 1 >= total} onClick={() => onChange(page + 1)}>
        {t('common.next')}
      </Button>
    </div>
  )
}
