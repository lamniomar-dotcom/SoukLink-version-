import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { Select } from '@/components/form'
import { Pager } from '@/components/Pager'
import { EmptyState, QueryView } from '@/components/states'
import { StatusBadge } from '@/components/StatusBadge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listOrders } from '@/services/orders'
import type { OrderStatus } from '@/types'
import { formatDate, formatPrice } from '@/utils/format'
import { pageParam } from '@/utils/navigation'

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled']

interface Props {
  title: string
  /** Where an order opens, e.g. `/merchant/orders`. */
  basePath: string
  /** Name shown in the list: the store for customers, the customer for merchants. */
  show: 'store' | 'customer' | 'both'
  customerId?: string
  storeId?: string
}

export function OrderList({ title, basePath, show, customerId, storeId }: Props) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find((value) => value === params.get('status')) ?? ''
  const page = pageParam(params)
  const query = useQuery({
    queryKey: ['orders', { customerId, storeId, status, page }],
    queryFn: () => listOrders({ customerId, storeId, status, page }),
  })
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{title}</h1>
        <Select className="w-48" aria-label={t('common.status')} value={status} onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}>
          <option value="">{t('common.all')}</option>
          {STATUSES.map((value) => <option key={value} value={value}>{t(`status.order.${value}`)}</option>)}
        </Select>
      </div>
      <QueryView query={query}>
        {({ rows, count }) => (
          <>
            {rows.length ? (
              <div className="rounded-xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-start">{t('order.number')}</TableHead>
                      {show !== 'customer' && <TableHead className="text-start">{t('order.store')}</TableHead>}
                      {show !== 'store' && <TableHead className="text-start">{t('order.customer')}</TableHead>}
                      <TableHead className="text-start">{t('common.date')}</TableHead>
                      <TableHead className="text-start">{t('common.status')}</TableHead>
                      <TableHead className="text-end">{t('cart.total')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell><Link to={`${basePath}/${order.id}`} className="font-medium text-primary underline">{order.order_number}</Link></TableCell>
                        {show !== 'customer' && <TableCell>{order.store_name}</TableCell>}
                        {show !== 'store' && <TableCell>{order.contact_name}</TableCell>}
                        <TableCell>{formatDate(order.created_at)}</TableCell>
                        <TableCell><StatusBadge kind="order" status={order.status} /></TableCell>
                        <TableCell className="text-end">{formatPrice(order.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : <EmptyState text={t('order.none')} />}
            <Pager page={page} count={count} onChange={(next) => setParams({ ...(status && { status }), page: String(next) })} />
          </>
        )}
      </QueryView>
    </div>
  )
}
