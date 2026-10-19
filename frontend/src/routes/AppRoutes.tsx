import { Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { HomePage } from '../features/shop/home/HomePage'
import { PlaceholderPage } from '../features/shop/PlaceholderPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="articles" element={<PlaceholderPage titleKey="articles" />} />
        <Route path="orders" element={<PlaceholderPage titleKey="myOrders" />} />
        <Route path="login" element={<PlaceholderPage titleKey="login" />} />
        <Route path="legal/:page" element={<PlaceholderPage titleKey="placeholderPage" />} />
      </Route>
    </Routes>
  )
}
