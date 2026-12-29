import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pager } from '@/components/Pager'
import { SearchForm } from '@/components/SearchForm'
import { EmptyState, QueryView } from '@/components/states'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAction } from '@/hooks/useAction'
import { listUsers, setUserSuspended } from '@/services/admin'
import type { Profile } from '@/types'
import { formatDate } from '@/utils/format'

export function AdminUsers({ role }: { role: 'customer' | 'merchant' }) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [suspending, setSuspending] = useState<Profile | null>(null)
  const query = useQuery({ queryKey: ['admin-users', role, search, page], queryFn: () => listUsers(role, search, page) })
  const change = useAction(({ id, suspended }: { id: string; suspended: boolean }) => setUserSuspended(id, suspended), {
    refresh: [['admin-users'], ['admin-stores'], ['admin-stats']], success: t('common.saved'), onSuccess: () => setSuspending(null),
  })
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{role === 'customer' ? t('nav.customers') : t('nav.merchants')}</h1>
      <SearchForm placeholder={`${t('common.name')} / ${t('common.email')}`} onSearch={(text) => { setSearch(text); setPage(0) }} />
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <ul className="divide-y rounded-xl border bg-card">
                {rows.map((user) => (
                  <li key={user.id} className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-48 flex-1">
                      <p className="font-medium">{user.full_name || user.email}</p>
                      <p className="text-sm break-all text-muted-foreground"><span dir="ltr">{user.email}</span> · <span dir="ltr">{user.phone}</span></p>
                      <p className="text-xs text-muted-foreground">{formatDate(user.created_at)}</p>
                    </div>
                    <StatusBadge kind="account" status={user.is_suspended ? 'suspended' : 'active'} />
                    <Button
                      variant="outline" size="sm" disabled={change.isPending}
                      onClick={() => (user.is_suspended ? change.mutate({ id: user.id, suspended: false }) : setSuspending(user))}
                    >
                      {user.is_suspended ? t('admin.reactivate') : t('admin.suspend')}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : <EmptyState text={t('admin.noUsers')} />}
            <Pager page={page} count={count} onChange={setPage} />
          </>
        )}
      </QueryView>
      <ConfirmDialog
        open={suspending !== null} title={suspending?.full_name || t('admin.suspend')} text={t('admin.confirmSuspend')} action={t('admin.suspend')}
        destructive pending={change.isPending} onClose={() => setSuspending(null)}
        onConfirm={() => suspending && change.mutate({ id: suspending.id, suspended: true })}
      />
    </div>
  )
}
