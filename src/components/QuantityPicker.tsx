import { Minus, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

interface Props {
  value: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
}

export function QuantityPicker({ value, max, disabled, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-label={t('product.quantity')} className="flex items-center gap-2">
      <Button variant="outline" size="icon-sm" aria-label={t('product.decrease')} disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>
        <Minus />
      </Button>
      <span className="min-w-8 text-center tabular-nums" aria-live="polite">{value}</span>
      <Button variant="outline" size="icon-sm" aria-label={t('product.increase')} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Plus />
      </Button>
    </div>
  )
}
