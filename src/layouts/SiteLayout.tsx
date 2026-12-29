import { LogOut, Menu, ShoppingCart, User, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { LanguageButton } from '@/components/LanguageButton'
import { Logo } from '@/components/Logo'
import { NotificationBell } from '@/components/NotificationBell'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { useCart } from '@/hooks/useCart'
import { cn } from '@/lib/utils'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary', isActive && 'text-primary underline underline-offset-8')

export function SiteLayout() {
  const { t } = useTranslation()
  const { userId, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const cart = useCart()
  const logout = useAction(signOut, { onSuccess: () => void navigate('/') })
  const count = cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4">
          <Button
            variant="ghost" size="icon" className="md:hidden" aria-label={t('common.menu')} aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
          <Logo />
          <nav
            onClick={() => setOpen(false)}
            className={cn(
              'absolute inset-x-0 top-16 flex-col border-b bg-background p-3 md:static md:ms-6 md:flex md:flex-row md:border-0 md:p-0',
              open ? 'flex' : 'hidden',
            )}
          >
            <NavLink to="/stores" className={linkClass}>{t('nav.stores')}</NavLink>
            <NavLink to="/products" className={linkClass}>{t('nav.products')}</NavLink>
            {profile?.role === 'customer' && <NavLink to="/orders" className={linkClass}>{t('nav.orders')}</NavLink>}
            {profile?.role === 'merchant' && <NavLink to="/merchant" className={linkClass}>{t('nav.merchantSpace')}</NavLink>}
            {profile?.role === 'admin' && <NavLink to="/admin" className={linkClass}>{t('nav.adminSpace')}</NavLink>}
            {userId && (
              <div className="mt-2 flex gap-2 border-t pt-2 sm:hidden">
                <LanguageButton />
                <Button variant="ghost" size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>{t('nav.logout')}</Button>
              </div>
            )}
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <div className={cn(userId && 'hidden sm:block')}><LanguageButton /></div>
            {profile?.role === 'customer' && (
              <Link to="/cart" aria-label={`${t('nav.cart')} (${count})`} className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative')}>
                <ShoppingCart className="size-5" />
                {count > 0 && (
                  <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-white">{count}</span>
                )}
              </Link>
            )}
            {userId ? (
              <>
                <NotificationBell />
                <Link to="/profile" aria-label={t('nav.profile')} className={buttonVariants({ variant: 'ghost', size: 'icon' })}>
                  <User className="size-5" />
                </Link>
                <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={t('nav.logout')} disabled={logout.isPending} onClick={() => logout.mutate()}>
                  <LogOut className="size-5" />
                </Button>
              </>
            ) : (
              <Link to="/login" className={buttonVariants({ size: 'sm' })}>{t('nav.login')}</Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8"><Outlet /></main>
      <footer className="bg-primary py-8 text-sm text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4"><strong>SoukLink</strong> · {t('home.footer')}</div>
      </footer>
    </div>
  )
}
