import { Navigate, Route, Routes } from 'react-router'
import { OrderView } from '@/components/OrderView'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { AdminCategories } from './admin/AdminCategories'
import { AdminDashboard } from './admin/AdminDashboard'
import { AdminOrders } from './admin/AdminOrders'
import { AdminPayments } from './admin/AdminPayments'
import { AdminStores } from './admin/AdminStores'
import { AdminUsers } from './admin/AdminUsers'

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout area="admin" />}>
        <Route index element={<AdminDashboard />} />
        <Route path="stores" element={<AdminStores />} />
        <Route path="customers" element={<AdminUsers key="customer" role="customer" />} />
        <Route path="merchants" element={<AdminUsers key="merchant" role="merchant" />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<OrderView role="admin" />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  )
}
