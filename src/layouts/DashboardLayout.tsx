import {
  Boxes, ClipboardList, CreditCard, ExternalLink, LayoutDashboard, LogOut, Package, Store, Tags, Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { LanguageButton } from '@/components/LanguageButton'
import { Logo } from '@/components/Logo'
import { NotificationBell } from '@/components/NotificationBell'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/utils'

const LINKS = {
  merchant: [
    { to: '/merchant', key: 'dashboard', icon: LayoutDashboard },
    { to: '/merchant/orders', key: 'storeOrders', icon: ClipboardList },
    { to: '/merchant/products', key: 'products', icon: Package },
    { to: '/merchant/inventory', key: 'inventory', icon: Boxes },
    { to: '/merchant/store', key: 'myStore', icon: Store },
  ],
  admin: [
    { to: '/admin', key: 'dashboard', icon: LayoutDashboard },
    { to: '/admin/stores', key: 'stores', icon: Store },
    { to: '/admin/customers', key: 'customers', icon: Users },
    { to: '/admin/merchants', key: 'merchants', icon: Users },
    { to: '/admin/categories', key: 'categories', icon: Tags },
    { to: '/admin/orders', key: 'storeOrders', icon: ClipboardList },
    { to: '/admin/payments', key: 'payments', icon: CreditCard },
  ],
} as const

export function DashboardLayout({ area }: { area: 'merchant' | 'admin' }) {
  const { t } = useTranslation()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const logout = useAction(signOut, { onSuccess: () => void navigate('/') })

  return (
    <div className="min-h-svh bg-muted">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="flex h-16 items-center gap-1 px-4">
          <Logo to={`/${area}`} />
          <div className="ms-auto flex items-center gap-1">
            <LanguageButton />
            <Link to="/" aria-label={t('nav.site')} title={t('nav.site')} className={buttonVariants({ variant: 'ghost', size: 'icon' })}>
              <ExternalLink className="size-5" />
            </Link>
            <NotificationBell />
            <Button variant="ghost" size="icon" aria-label={t('nav.logout')} disabled={logout.isPending} onClick={() => logout.mutate()}>
              <LogOut className="size-5" />
            </Button>
          </div>
        </div>
      </header>
      <div className="lg:grid lg:grid-cols-[14rem_1fr]">
        <nav className="flex gap-1 overflow-x-auto border-b bg-background p-2 lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:flex-col lg:border-e lg:border-b-0 lg:p-3">
          {LINKS[area].map(({ to, key, icon: Icon }) => (
            <NavLink
              key={to} to={to} end={to === `/${area}`}
              className={({ isActive }) =>
                cn('flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary',
                  isActive && 'bg-primary text-primary-foreground hover:bg-primary')}
            >
              <Icon className="size-4" aria-hidden />
              {t(`nav.${key}`)}
            </NavLink>
          ))}
        </nav>
        <main className="min-w-0 p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  )
}
