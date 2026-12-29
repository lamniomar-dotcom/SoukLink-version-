import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SalesStats } from '@/types'
import { formatPrice } from '@/utils/format'

export function StatTile({ label, value, icon: Icon }: { label: string; value: string | number; icon: LucideIcon }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4" aria-hidden />{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  )
}

const shortDay = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`

/** Daily completed sales, with the same figures available as a table. */
export function SalesChart({ daily }: { daily: SalesStats['daily'] }) {
  const { t, i18n } = useTranslation()
  const rtl = i18n.language === 'ar'
  const title = t('merchant.sales30')
  return (
    <section className="min-w-0 rounded-xl border bg-card p-5">
      <h2 className="mb-4 font-semibold">{title} (DH)</h2>
      {daily.some((day) => day.revenue > 0) ? (
        <>
          <div dir="ltr" className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickFormatter={shortDay} reversed={rtl} tickLine={false} axisLine={false} minTickGap={24} tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
                <YAxis orientation={rtl ? 'right' : 'left'} width={52} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
                <Tooltip
                  cursor={{ fill: 'var(--muted)' }}
                  content={({ active, payload }) => {
                    const day = payload?.[0]?.payload as SalesStats['daily'][number] | undefined
                    if (!active || !day) return null
                    return (
                      <div dir={rtl ? 'rtl' : 'ltr'} className="rounded-md border bg-popover px-3 py-2 text-sm shadow-md">
                        <strong>{formatPrice(day.revenue)}</strong>
                        <p className="text-muted-foreground">{shortDay(day.day)} · {t('merchant.orders')} : {day.orders}</p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="revenue" fill="var(--fresh)" radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-primary">{t('common.view')} : {title}</summary>
            <table className="mt-2 w-full">
              <thead><tr className="border-b">
                <th className="py-1 text-start">{t('common.date')}</th>
                <th className="text-end">{t('merchant.orders')}</th>
                <th className="text-end">{t('merchant.revenue')}</th>
              </tr></thead>
              <tbody>
                {daily.filter((day) => day.orders || day.revenue).map((day) => (
                  <tr key={day.day}><td className="py-1">{shortDay(day.day)}</td><td className="text-end">{day.orders}</td><td className="text-end">{formatPrice(day.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      ) : <p className="py-12 text-center text-muted-foreground">{t('merchant.noSales')}</p>}
    </section>
  )
}

export function TopProducts({ products }: { products: SalesStats['top_products'] }) {
  const { t } = useTranslation()
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="mb-4 font-semibold">{t('merchant.topProducts')}</h2>
      {products.length ? (
        <ol className="space-y-3 text-sm">
          {products.map((product) => (
            <li key={product.name} className="flex justify-between gap-3">
              <span>{product.name} <span className="text-muted-foreground">× {product.quantity}</span></span>
              <span className="shrink-0 font-medium">{formatPrice(product.revenue)}</span>
            </li>
          ))}
        </ol>
      ) : <p className="text-muted-foreground">{t('merchant.noSales')}</p>}
    </section>
  )
}
