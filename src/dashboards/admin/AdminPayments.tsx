import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { Select } from '@/components/form'
import { Pager } from '@/components/Pager'
import { EmptyState, QueryView } from '@/components/states'
import { StatusBadge } from '@/components/StatusBadge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listPayments } from '@/services/admin'
import { onlinePaymentsEnabled } from '@/services/orders'
import type { PaymentStatus } from '@/types'
import { formatDate, formatPrice } from '@/utils/format'
import { pageParam } from '@/utils/navigation'

const STATUSES: PaymentStatus[] = ['pending', 'paid', 'failed', 'refunded', 'cancelled']

export function AdminPayments() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find((value) => value === params.get('status')) ?? ''
  const page = pageParam(params)
  const query = useQuery({ queryKey: ['payments', status, page], queryFn: () => listPayments(status, page) })
  const online = useQuery({ queryKey: ['online-payments'], queryFn: onlinePaymentsEnabled })
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('nav.payments')}</h1>
        <Select className="w-48" aria-label={t('common.status')} value={status} onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}>
          <option value="">{t('common.all')}</option>
          {STATUSES.map((value) => <option key={value} value={value}>{t(`status.payment.${value}`)}</option>)}
        </Select>
      </div>
      {online.data !== undefined && <p className="text-sm text-muted-foreground">{online.data ? t('admin.onlineOn') : t('admin.onlineOff')}</p>}
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <div className="rounded-xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {[t('order.number'), t('order.store'), t('order.customer'), t('admin.method'), t('common.date'), t('common.status')].map((head) => <TableHead key={head} className="text-start">{head}</TableHead>)}
                      <TableHead className="text-end">{t('admin.amount')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell><Link to={`/admin/orders/${payment.order_id}`} className="font-medium text-primary underline">{payment.order?.order_number}</Link></TableCell>
                        <TableCell>{payment.order?.store_name}</TableCell>
                        <TableCell>{payment.order?.contact_name}</TableCell>
                        <TableCell>{t(`status.method.${payment.method}`)}</TableCell>
                        <TableCell>{formatDate(payment.paid_at ?? payment.created_at)}</TableCell>
                        <TableCell><StatusBadge kind="payment" status={payment.status} /></TableCell>
                        <TableCell className="text-end">{formatPrice(payment.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : <EmptyState text={t('admin.noPayments')} />}
            <Pager page={page} count={count} onChange={(next) => setParams({ ...(status && { status }), page: String(next) })} />
          </>
        )}
      </QueryView>
    </div>
  )
}
