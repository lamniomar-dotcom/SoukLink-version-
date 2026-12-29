import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Props {
  placeholder: string
  initial?: string
  onSearch: (text: string) => void
}

export function SearchForm({ placeholder, initial = '', onSearch }: Props) {
  const { t } = useTranslation()
  const [text, setText] = useState(initial)
  return (
    <form role="search" className="flex w-full gap-2" onSubmit={(event) => { event.preventDefault(); onSearch(text.trim()) }}>
      <Input
        type="search" className="bg-background text-foreground" value={text} placeholder={placeholder}
        aria-label={placeholder} maxLength={80} onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="secondary"><Search aria-hidden />{t('common.search')}</Button>
    </form>
  )
}
