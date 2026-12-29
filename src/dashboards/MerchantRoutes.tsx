import { Navigate, Route, Routes } from 'react-router'
import { OrderView } from '@/components/OrderView'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { MerchantArea } from './merchant/MerchantArea'
import { MerchantDashboard } from './merchant/MerchantDashboard'
import { MerchantInventory } from './merchant/MerchantInventory'
import { MerchantOrders } from './merchant/MerchantOrders'
import { MerchantProducts } from './merchant/MerchantProducts'
import { MerchantStore } from './merchant/MerchantStore'

export default function MerchantRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout area="merchant" />}>
        <Route element={<MerchantArea />}>
          <Route index element={<MerchantDashboard />} />
          <Route path="orders" element={<MerchantOrders />} />
          <Route path="orders/:id" element={<OrderView role="merchant" />} />
          <Route path="products" element={<MerchantProducts />} />
          <Route path="inventory" element={<MerchantInventory />} />
          <Route path="store" element={<MerchantStore />} />
          <Route path="*" element={<Navigate to="/merchant" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
