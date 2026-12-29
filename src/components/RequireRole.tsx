import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router'
import { ErrorState, Loading } from '@/components/states'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import type { Role } from '@/types'
import { homeOf } from '@/utils/navigation'

/**
 * Hides pages from the wrong audience. This is only for navigation:
 * the database policies are what actually protect the data.
 */
export function RequireRole({ roles }: { roles?: Role[] }) {
  const { t } = useTranslation()
  const { userId, profile, loading, error, retry, signOut } = useAuth()
  const logout = useAction(signOut)
  const location = useLocation()
  if (loading) return <Loading />
  if (!userId) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (!profile) return <ErrorState error={error} onRetry={retry} />
  if (profile.is_suspended) {
    return (
      <div role="alert" className="mx-auto max-w-md space-y-4 px-4 py-20 text-center">
        <p>{t('auth.suspended')}</p>
        <Button variant="outline" onClick={() => logout.mutate()}>{t('nav.logout')}</Button>
      </div>
    )
  }
  if (roles && !roles.includes(profile.role)) return <Navigate to={homeOf(profile.role)} replace />
  return <Outlet />
}
