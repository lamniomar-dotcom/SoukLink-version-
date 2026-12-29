import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Select } from '@/components/form'
import { Pager } from '@/components/Pager'
import { EmptyState, QueryView } from '@/components/states'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAction } from '@/hooks/useAction'
import { listAllStores, setStoreStatus } from '@/services/admin'
import type { StoreStatus } from '@/types'
import { pageParam } from '@/utils/navigation'

const STATUSES: StoreStatus[] = ['pending', 'approved', 'rejected', 'suspended']
const ACTIONS: Record<StoreStatus, { status: StoreStatus; label: 'approve' | 'reject' | 'suspend' | 'reactivate' }[]> = {
  pending: [{ status: 'approved', label: 'approve' }, { status: 'rejected', label: 'reject' }],
  approved: [{ status: 'suspended', label: 'suspend' }],
  rejected: [{ status: 'approved', label: 'approve' }],
  suspended: [{ status: 'approved', label: 'reactivate' }],
}

export function AdminStores() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find((value) => value === params.get('status')) ?? ''
  const page = pageParam(params)
  const query = useQuery({ queryKey: ['admin-stores', status, page], queryFn: () => listAllStores(status, page) })
  const change = useAction((input: { id: string; status: StoreStatus }) => setStoreStatus(input.id, input.status), {
    refresh: [['admin-stores'], ['admin-stats'], ['stores']], success: t('common.saved'),
  })
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.stores')}</h1>
        <Select className="w-48" aria-label={t('common.status')} value={status} onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}>
          <option value="">{t('common.all')}</option>
          {STATUSES.map((value) => <option key={value} value={value}>{t(`status.store.${value}`)}</option>)}
        </Select>
      </div>
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <ul className="divide-y rounded-xl border bg-card">
                {rows.map((store) => (
                  <li key={store.id} className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-56 flex-1 text-sm">
                      <p className="text-base font-medium">{store.name}</p>
                      <p>{store.address}, {store.city} · <span dir="ltr">{store.phone}</span></p>
                      <p className="text-muted-foreground">{t('admin.owner')} : {store.owner?.full_name} · <span dir="ltr">{store.owner?.email}</span></p>
                      {store.description && <p className="mt-1 text-muted-foreground">{store.description}</p>}
                    </div>
                    <StatusBadge kind="store" status={store.status} />
                    <div className="flex gap-2">
                      {ACTIONS[store.status].map((action) => (
                        <Button
                          key={action.label} size="sm" variant={action.status === 'approved' ? 'default' : 'outline'} disabled={change.isPending}
                          onClick={() => change.mutate({ id: store.id, status: action.status })}
                        >
                          {t(`admin.${action.label}`)}
                        </Button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <EmptyState text={t('store.none')} />}
            <Pager page={page} count={count} onChange={(next) => setParams({ ...(status && { status }), page: String(next) })} />
          </>
        )}
      </QueryView>
    </div>
  )
}
