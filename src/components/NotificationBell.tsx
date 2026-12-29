import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/utils'
import { listNotifications, markNotificationsRead } from '@/services/account'
import type { AppNotification, OrderStatus, Role, StoreStatus } from '@/types'
import { formatDate } from '@/utils/format'

function targetOf(item: AppNotification, role: Role): string {
  if (item.type === 'store_pending') return '/admin/stores?status=pending'
  if (item.type === 'store_status') return '/merchant/store'
  return role === 'customer' ? `/orders/${item.data.order_id}` : `/${role}/orders/${item.data.order_id}`
}

export function NotificationBell() {
  const { t } = useTranslation()
  const { userId, profile } = useAuth()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const query = useQuery({ queryKey: ['notifications'], queryFn: listNotifications, enabled: Boolean(userId) })
  const markRead = useAction(markNotificationsRead, { refresh: [['notifications']] })
  const unread = query.data?.filter((item) => !item.read_at).length ?? 0

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!profile) return null

  const textOf = ({ type, data }: AppNotification) => {
    const number = data.order_number
    const store = data.store_name
    switch (type) {
      case 'order_new': return t('notification.order_new', { number })
      case 'order_status':
        return t('notification.order_status', { number, status: t(`status.order.${data.status as OrderStatus}`) })
      case 'store_pending': return t('notification.store_pending', { store })
      case 'store_status':
        return t('notification.store_status', { store, status: t(`status.store.${data.status as StoreStatus}`) })
    }
  }

  return (
    <div ref={container} className="relative">
      <Button
        variant="ghost" size="icon" aria-expanded={open}
        aria-label={`${t('nav.notifications')} (${unread})`}
        onClick={() => {
          setOpen(!open)
          if (!open && unread) markRead.mutate()
        }}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-destructive px-1 text-[10px] leading-4 text-white">{unread}</span>
        )}
      </Button>
      {open && (
        <div className="fixed inset-x-3 top-16 z-50 max-h-96 overflow-y-auto rounded-lg border bg-popover shadow-lg sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2 sm:w-80">
          {query.data?.length ? query.data.map((item) => (
            <Link
              key={item.id} to={targetOf(item, profile.role)} onClick={() => setOpen(false)}
              className={cn('block border-b px-4 py-3 text-sm last:border-0 hover:bg-muted', !item.read_at && 'bg-secondary')}
            >
              {textOf(item)}
              <span className="block text-xs text-muted-foreground">{formatDate(item.created_at)}</span>
            </Link>
          )) : <p className="p-6 text-center text-sm text-muted-foreground">{t('notification.none')}</p>}
        </div>
      )}
    </div>
  )
}
