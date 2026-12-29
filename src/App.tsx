import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Route, Routes } from 'react-router'
import { OrderView } from '@/components/OrderView'
import { RequireRole } from '@/components/RequireRole'
import { EmptyState, Loading } from '@/components/states'
import { useAuth } from '@/contexts/auth'
import { useLiveUpdates } from '@/hooks/useLiveUpdates'
import { SiteLayout } from '@/layouts/SiteLayout'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { CartPage } from '@/pages/customer/CartPage'
import { CheckoutPage } from '@/pages/customer/CheckoutPage'
import { HomePage } from '@/pages/customer/HomePage'
import { OrdersPage } from '@/pages/customer/OrdersPage'
import { ProductPage } from '@/pages/customer/ProductPage'
import { ProductsPage } from '@/pages/customer/ProductsPage'
import { ProfilePage } from '@/pages/customer/ProfilePage'
import { StorePage } from '@/pages/customer/StorePage'
import { StoresPage } from '@/pages/customer/StoresPage'

// Dashboards load on demand, so customers do not download them.
const MerchantRoutes = lazy(() => import('@/dashboards/MerchantRoutes'))
const AdminRoutes = lazy(() => import('@/dashboards/AdminRoutes'))

function NotFound() {
  const { t } = useTranslation()
  return <EmptyState text={t('errors.notFound')} />
}

export default function App() {
  const { userId } = useAuth()
  useLiveUpdates(userId)
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<RequireRole roles={['merchant']} />}>
          <Route path="/merchant/*" element={<MerchantRoutes />} />
        </Route>
        <Route element={<RequireRole roles={['admin']} />}>
          <Route path="/admin/*" element={<AdminRoutes />} />
        </Route>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="stores" element={<StoresPage />} />
          <Route path="stores/:id" element={<StorePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:id" element={<ProductPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route element={<RequireRole />}>
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route element={<RequireRole roles={['customer']} />}>
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:id" element={<OrderView role="customer" />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

